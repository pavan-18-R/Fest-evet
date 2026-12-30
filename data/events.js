/* 12 events. fee is in paise (20000 = Rs 200). day is an index into config.dates.
   eligibility: empty array = open to all. premium = not covered by Day/Full pass. */
(function () {
  const D = FEST_DATA.config.dates;
  const E = (id, title, category, track, venue, day, start, end, capacity, fee, min, max, years, depts, rules, premium, featured) =>
    ({ id, title, category, track, venue, date: D[day], start, end, capacity, fee, teamSize: { min, max },
       eligibility: { years, depts }, rules, premium: !!premium, featured: !!featured, banner: "" });
  FEST_DATA.events = [
    E("E1","Hackathon 24h","technical","coding","CS Block Hall",0,"09:00","09:00+1",60,20000,2,4,[2,3,4],["CSE","IT","ECE"],
      "Build a working prototype in 24 hours. Bring your own laptop. All code must be written during the event.",true,true),
    E("E2","AI Seminar","technical","ai","Main Auditorium",0,"10:00","12:00",150,0,1,1,[],[],
      "Carry your college ID. Entry closes 10 minutes after the start."),
    E("E3","Code Sprint","technical","coding","Lab 2",1,"10:00","12:00",40,10000,1,1,[],["CSE","IT","ECE","EEE"],
      "Individual contest. C, C++, Java or Python. No internet or phones.",false,true),
    E("E4","Robo Race","technical","robotics","Mech Workshop",1,"13:00","16:00",8,30000,2,4,[],[],
      "Bot must fit within 25 x 25 cm and run on its own batteries.",true),
    E("E5","Battle of Bands","cultural","music","Open Air Stage",1,"17:00","20:00",12,50000,3,8,[],[],
      "10 minute slot including setup. Drum kit is provided.",true,true),
    E("E6","Solo Dance","cultural","dance","Main Auditorium",0,"14:00","17:00",30,15000,1,1,[],[],
      "3 to 5 minutes. Submit your music file a day before."),
    E("E7","Street Play","cultural","theatre","Amphitheatre",2,"10:00","12:00",10,20000,5,10,[],[],
      "8 to 12 minutes. No offensive content."),
    E("E8","Futsal 5-a-side","sports","outdoor","Sports Ground",2,"09:00","13:00",16,60000,5,7,[],[],
      "Knockout format. Studded boots are not allowed.",true),
    E("E9","Chess Open","sports","indoor","Library Hall",0,"10:00","13:00",32,5000,1,1,[],[],
      "Swiss system, 10+5 time control."),
    E("E10","UI/UX Workshop","workshop","design","Seminar Hall B",1,"14:00","17:00",35,25000,1,1,[],[],
      "Laptop with Figma installed. Certificate on completion.",false,true),
    E("E11","IoT Workshop","workshop","robotics","ECE Lab",2,"14:00","17:00",25,30000,1,1,[2,3,4],["CSE","IT","ECE","EEE"],
      "Kits are shared between two participants."),
    E("E12","Quiz Bowl","technical","general","Seminar Hall A",2,"11:00","13:00",20,10000,2,2,[],[],
      "Teams of exactly two. Written prelims, then finals on stage.")
  ];
})();
