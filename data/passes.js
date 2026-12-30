/* price in paise. "covers" decides which events are free with the pass. */
FEST_DATA.passes = {
  none: { name:"No pass", price:0, blurb:"Pay only for the events you pick.", covers:"none" },
  day:  { name:"Day pass", price:29900, blurb:"All non-premium events on one chosen day.", covers:"day" },
  full: { name:"Full pass", price:69900, blurb:"All non-premium events on all three days.", covers:"standard" },
  vip:  { name:"VIP", price:149900, blurb:"Every event including premium ones, plus front-row seating.", covers:"all" }
};
/* Early-bird discount in paise, valid up to and including "until". */
FEST_DATA.discounts = { until:"2027-01-15", day:5000, full:10000, vip:20000 };
FEST_DATA.sponsors = [
  { name:"NovaTech", tier:"Title" }, { name:"ByteWorks", tier:"Gold" }, { name:"GreenGrid", tier:"Gold" },
  { name:"Campus Cafe", tier:"Silver" }, { name:"PixelPrint", tier:"Silver" }, { name:"RideOn", tier:"Silver" }
];
FEST_DATA.gallery = ["Opening night","Hackathon floor","Robo arena","Band on stage","Dance finals","Futsal final","Design studio","Prize day"];
