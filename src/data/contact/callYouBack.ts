export interface LocationDirectoryItem {
  name: string;
  detail: string;
  actionText: string;
  actionHref: string;
}

export interface CallYouBackData {
  eyebrow: string;
  titleTop: string;
  titleAccent: string;
  directoryEyebrow: string;
  location: LocationDirectoryItem;
}

export const callYouBackData: CallYouBackData = {
  eyebrow: "REQUEST A CALLBACK",
  titleTop: "WE'LL CALL YOU",
  titleAccent: "Back.",
  directoryEyebrow: "WHERE TO FIND US",
  location:
  {
    name: "Head office",
    detail:
      "405, 4th Floor, The Summit Business Bay, Near WEH Metro Station, Andheri-Kurla Road, Andheri (East), Mumbai 400093",
    actionText: "MAP",
    actionHref: "https://maps.google.com/?q=The+Summit+Business+Bay+Andheri",
  },
};
