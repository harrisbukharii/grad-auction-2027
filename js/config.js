/* =============================================================
   AUCTION SETTINGS. Edit the text between the quotes.
   Anything marked "to be announced" is a placeholder.
   ============================================================= */
window.AUCTION_CONFIG = {
  schoolName: "Webber Academy",
  classYear: "2027",
  eventTitle: "Graduation Silent Auction",

  event: {
    dateText: "Wednesday, December 9, 2026",
    timeText: "6:30 pm to 8:00 pm",
    location: "Webber Academy PAC",
    biddingClosesText: "8:00 pm",
    winnersText: "Winners are announced at 8:00 pm in the PAC Lobby.",

    // Calgary time: use -07:00 in winter (MST), -06:00 in summer (MDT).
    // The countdown runs to biddingOpensAt. Between open and close the
    // hero says bidding is open; after biddingClosesAt the closed banner shows.
    biddingOpensAt: "2026-12-09T18:30:00-07:00",
    biddingClosesAt: "2026-12-09T20:00:00-07:00",
    openNowText: "Bidding is open now until 8:00 pm in the PAC"
  },

  paymentText: "Payment details will be shared before the event.",
  pickupText: "Pickup details will be shared before the event.",
  contactText: "Questions? Contact the graduation committee. Contact details coming soon.",

  closedMessage:
    "Bidding has closed. Winners are announced in the PAC Lobby. Thank you to every donor, bidder and volunteer who made this night possible for the Class of 2027.",

  // Google Sheet link: File > Share > Publish to web > (items tab) > CSV.
  // Leave empty to use the backup file data/items.csv.
  // Use the link for the public "Website" tab ONLY, never the main tracking tab.
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTIkTI8KGafCXlc8MSxdA-6UKS0vBHvg339GoYIazlOQrvfcwmes4IJPp4RyZWGNNtbSoOI5vNQmf9m/pub?gid=998479563&single=true&output=csv",

  currency: "CAD"
};
