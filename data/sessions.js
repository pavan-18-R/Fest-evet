/* 30 sessions. eventId links a session to an event (used for clash checks);
   an empty eventId is an open session anyone can attend. */
(function () {
  const D = FEST_DATA.config.dates;
  const rows = [
    ["","Inauguration Ceremony","",0,"08:00","09:00","Main Auditorium","general"],
    ["E1","Hackathon: 24h build","P2",0,"09:00","09:00+1","CS Block Hall","coding"],
    ["E2","Keynote: AI in everyday India","P1",0,"10:00","11:00","Main Auditorium","ai"],
    ["E2","AI Q and A panel","P1",0,"11:00","12:00","Main Auditorium","ai"],
    ["E9","Chess Open rounds","",0,"10:00","13:00","Library Hall","indoor"],
    ["","Talk: Designing for first-time users","P3",0,"12:00","13:00","Seminar Hall B","design"],
    ["E6","Solo Dance prelims","P5",0,"14:00","15:30","Main Auditorium","dance"],
    ["E6","Solo Dance finals","P5",0,"15:30","17:00","Main Auditorium","dance"],
    ["","Talk: Robots at work","P4",0,"15:00","16:00","Seminar Hall A","robotics"],
    ["","Open mic evening","P6",0,"18:00","19:30","Amphitheatre","music"],
    ["E3","Code Sprint round 1","P2",1,"10:00","11:00","Lab 2","coding"],
    ["E3","Code Sprint final","P2",1,"11:00","12:00","Lab 2","coding"],
    ["","Talk: Careers in product design","P3",1,"10:00","11:00","Seminar Hall A","design"],
    ["","Talk: Sports science basics","P7",1,"11:00","12:00","Seminar Hall A","outdoor"],
    ["E4","Robo Race time trials","P4",1,"13:00","14:30","Mech Workshop","robotics"],
    ["E4","Robo Race knockouts","P4",1,"14:30","16:00","Mech Workshop","robotics"],
    ["E10","UX research basics","P3",1,"14:00","15:30","Seminar Hall B","design"],
    ["E10","Figma prototyping lab","P3",1,"15:30","17:00","Seminar Hall B","design"],
    ["E5","Battle of Bands","P6",1,"17:00","20:00","Open Air Stage","music"],
    ["","Startup stories","P2",1,"12:00","13:00","Main Auditorium","general"],
    ["E8","Futsal league matches","P7",2,"09:00","11:00","Sports Ground","outdoor"],
    ["E8","Futsal knockouts","P7",2,"11:00","13:00","Sports Ground","outdoor"],
    ["E7","Street Play performances","P5",2,"10:00","12:00","Amphitheatre","theatre"],
    ["E12","Quiz Bowl prelims","",2,"11:00","12:00","Seminar Hall A","general"],
    ["E12","Quiz Bowl final","",2,"12:00","13:00","Seminar Hall A","general"],
    ["E11","IoT sensors hands-on","P8",2,"14:00","15:30","ECE Lab","robotics"],
    ["E11","IoT cloud dashboard","P8",2,"15:30","17:00","ECE Lab","robotics"],
    ["","Talk: Smart farming","P8",2,"10:00","11:00","Seminar Hall B","ai"],
    ["","Music production masterclass","P6",2,"14:00","15:30","Seminar Hall B","music"],
    ["","Prize Distribution","",2,"18:00","19:30","Main Auditorium","general"]
  ];
  FEST_DATA.sessions = rows.map((r, i) => ({ id:"S"+(i+1), eventId:r[0], title:r[1], speakerId:r[2], day:D[r[3]], start:r[4], end:r[5], venue:r[6], track:r[7] }));
})();
