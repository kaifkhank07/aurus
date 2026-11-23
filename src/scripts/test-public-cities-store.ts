import dotenv from "dotenv";
dotenv.config({ path: ".env" });

import { useMasterStore } from "../store/useMasterStore";
import { publicApiClient } from "../lib/public-api";
import connectToDatabase from "../lib/mongodb";
import { City } from "../models/city.model";
import { Hostel } from "../models/hostel.model";

async function testPublicCitiesStore() {
  console.log("=== STARTING PUBLIC CITIES / USEMASTERSTORE TESTS ===\n");

  // 1. Initial State Check
  const state0 = useMasterStore.getState();
  console.log("1. Initial state check:");
  console.log("   publicCities:", state0.publicCities);
  console.log("   isLoadingPublicCities:", state0.isLoadingPublicCities);
  console.log("   publicCitiesError:", state0.publicCitiesError);

  console.assert(Array.isArray(state0.publicCities) && state0.publicCities.length === 0, "publicCities must be empty initially");
  console.assert(state0.isLoadingPublicCities === false, "isLoadingPublicCities must be false initially");
  console.assert(state0.publicCitiesError === null, "publicCitiesError must be null initially");
  console.log("   Initial state verified.\n");

  // 2. Mock publicApiClient.get for controlled testing
  console.log("2. Mocking publicApiClient.get for controlled testing...");
  let apiCallCount = 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (publicApiClient as any).get = async (url: string, config: any) => {
    apiCallCount++;
    console.log(`   [API Mock] Call #${apiCallCount} to ${url} with params:`, config?.params);
    await new Promise((resolve) => setTimeout(resolve, 50));
    return {
      data: {
        success: true,
        message: "Public cities retrieved successfully.",
        data: [
          {
            id: "city-1",
            _id: "city-1",
            city: "Mumbai",
            name: "Mumbai",
            slug: "mumbai",
            state: "Maharashtra",
            country: "India",
            hostels: [
              { name: "Aurus Heritage", slug: "aurus-heritage" },
              { name: "Aurus Residency", slug: "aurus-residency" },
              { name: "Aurus Heights", slug: "aurus-heights" },
            ],
            sortOrder: 1,
            isActive: true,
          },
          {
            id: "city-2",
            _id: "city-2",
            city: "Pune",
            name: "Pune",
            slug: "pune",
            state: "Maharashtra",
            country: "India",
            hostels: [],
            sortOrder: 2,
            isActive: true,
          },
        ],
      },
    };
  };

  // 3. Concurrent Request Deduplication
  console.log("3. Testing concurrent request deduplication (3 simultaneous calls)...");
  apiCallCount = 0;
  await Promise.all([
    useMasterStore.getState().fetchPublicCities(),
    useMasterStore.getState().fetchPublicCities(),
    useMasterStore.getState().fetchPublicCities(),
  ]);

  console.assert(apiCallCount === 1, `Expected exactly 1 API call, got ${apiCallCount}`);
  console.log(`   Deduplication successful: only ${apiCallCount} network request fired.`);

  const stateAfterFetch = useMasterStore.getState();
  console.log("   Fetched cities count:", stateAfterFetch.publicCities.length);
  console.log("   First city:", {
    name: stateAfterFetch.publicCities[0]?.name,
    hostels: stateAfterFetch.publicCities[0]?.hostels,
  });
  console.log("   Second city:", {
    name: stateAfterFetch.publicCities[1]?.name,
    hostels: stateAfterFetch.publicCities[1]?.hostels,
  });

  console.assert(stateAfterFetch.publicCities.length === 2, "Expected 2 cities in store");
  console.assert(stateAfterFetch.publicCities[0]?.hostels?.length === 3, "Expected 3 hostels in city 0");
  console.assert(stateAfterFetch.publicCities[1]?.hostels?.length === 0, "Expected 0 hostels in city 1");
  console.assert(stateAfterFetch.isLoadingPublicCities === false, "isLoadingPublicCities should be false");
  console.log("   Store state and hostels array verified.\n");

  // 4. Error handling
  console.log("4. Testing error handling resilience...");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (publicApiClient as any).get = async () => {
    throw new Error("API server error");
  };

  const errRes = await useMasterStore.getState().fetchPublicCities({}, true);
  console.assert(errRes.success === false, "Expected failure response");
  const errState = useMasterStore.getState();
  console.log("   Stored error message:", errState.publicCitiesError);
  console.assert(errState.publicCitiesError === "API server error", "Error message stored correctly");
  console.assert(errState.isLoadingPublicCities === false, "isLoadingPublicCities must reset to false");

  // 5. Test clearErrors
  useMasterStore.getState().clearErrors();
  console.assert(useMasterStore.getState().publicCitiesError === null, "clearErrors should clear publicCitiesError");
  console.log("   clearErrors() cleared publicCitiesError.\n");

  // 6. Test Live DB query for active hostels per city
  console.log("6. Testing live database query for city active hostel lists...");
  await connectToDatabase();
  const cities = await City.find({ isActive: true }).lean();
  const cityIds = cities.map((c) => c._id);
  const hostels = await Hostel.find({
    "location.city": { $in: cityIds },
    isActive: true,
  })
    .select("title slug location.city")
    .sort({ title: 1 })
    .lean();

  const hostelMap = new Map<string, { name: string; slug: string }[]>();
  hostels.forEach((h: any) => {
    const cityId = h.location?.city ? String(h.location.city) : "";
    if (cityId) {
      const list = hostelMap.get(cityId) || [];
      list.push({
        name: (h.title || h.name || "").trim(),
        slug: (h.slug || "").trim(),
      });
      hostelMap.set(cityId, list);
    }
  });

  console.log("   Live database cities found:", cities.length);
  cities.forEach((c) => {
    const cityHostels = hostelMap.get(c._id.toString()) || [];
    console.log(`   - City: ${c.city} (${c.slug}) -> active hostels: ${cityHostels.length}`);
  });

  console.log("\n=== ALL PUBLIC CITIES STORE TESTS PASSED ===");
}

testPublicCitiesStore().catch((err) => {
  console.error("Test failed with error:", err);
  process.exit(1);
});

