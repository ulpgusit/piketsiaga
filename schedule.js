(() => {
  const dates = [
    '2026-12-18','2026-12-19','2026-12-20','2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31',
    '2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-07','2027-01-08'
  ];
  const row = (name, pagi, sore, malam) => ({
    name,
    shifts: {
      Pagi: pagi.split('|'),
      Sore: sore.split('|'),
      Malam: malam.split('|')
    }
  });
  const areas = [
    row('GH Faekhu',
      'Irwan Harefa|Darman Jaya Laoli|Mei Idaman Zandroto|Yantonius Lase|Endriyanto Waruwu|Jecky Dohona|Mei Idaman Zandroto|Jecky Dohona|Indra Zai|Darman Jaya Laoli|Mei Idaman Zandroto|Jecky Dohona|Martinus Hulu|Titus Giawa|Martinus Hulu|Irwan Harefa|Indra Zai|Mei Idaman Zandroto|Darman Jaya Laoli|Jecky Dohona|Yantonius Lase|Irwan Harefa',
      'Indra Rizaldin Zai|Mei Idaman Zandroto|Darman Jaya Laoli|Irwan Harefa|Yantonius Lase|Endriyanto Waruwu|Arotetaro Telaumbanua|Darman Jaya Laoli|Amrul Waruwu|Mei Idaman Zandroto|Darman Jaya Laoli|Yantonius Lase|Indra Zai|Jecky Dohona|Irwan Harefa|Yantonius Lase|Arotetaro Telaumbanua|Darman Jaya Laoli|Endriyanto Waruwu|Mei Idaman Zandroto|Endriyanto Waruwu|Titus Giawa',
      'Jecky Dohona|Indra Rizaldin Zai|Jecky Mardian Dohona|Indra Zai|Darman Jaya Laoli|Yantonius Lase|Titus Giawa|Titus Giawa|Arotetaro Telaumbanua|Jecky Dohona|Irwan Harefa|Endriyanto Waruwu|Darman Jaya Laoli|Mei Idaman Zandroto|Arotetaro Telaumbanua|Endriyanto Waruwu|Jecky Dohona|Tulus Dawolo|Irwan Harefa|Darman Jaya Laoli|Mei Idaman Zandroto|Yantonius Lase'),
    row('Recloser Alasa',
      'Atonius Zalukhu|Berkat Selamat Zebua|Hermanto Telaumbanua|Obesokhi Tafonao|Yasato Hulu|Viktor Ndraha|Obesokhi Tafonao|Atonius Zalukhu|Viktor Ndraha|Martur Zebua|Martur Zebua|Atonius Zalukhu|Juiran Zebua|Yasato Hulu|Obesokhi Tafonao|Atonius Zalukhu|Hermanto Telaumbanua|Berkat Selamat Zebua|Juiran Zebua|Hermanto Telaumbanua|Obesokhi Tafonao|Viktor Ndraha',
      'Viktor Ndraha|Martur Zebua|Martur Zebua|Juiran Zebua|Hermanto Telaumbanua|Martur Zebua|Berkat Selamat Zebua|Viktor Ndraha|Atonius Zalukhu|Viktor Ndraha|Hermanto Telaumbanua|Juiran Zebua|Yasato Hulu|Viktor Ndraha|Juiran Zebua|Viktor Ndraha|Yasato Hulu|Martur Zebua|Atonius Zalukhu|Yasato Hulu|Martur Zebua|Yasato Hulu',
      'Yasato Hulu|Juiran Zebua|Berkat Selamat Zebua|Atonius Zalukhu|Atonius Zalukhu|Juiran Zebua|Atonius Zalukhu|Hermanto Telaumbanua|Yasato Hulu|Berkat Jaya Telaumbanua|Yasato Hulu|Martur Zebua|Hermanto Telaumbanua|Martur Zebua|Berkat Selamat Zebua|Juiran Zebua|Obesokhi Tafonao|Viktor Ndraha|Berkat Selamat Zebua|Juiran Zebua|Atonius Zalukhu|Martur Zebua'),
    row('LBS Hiliduho',
      'Berkat Selamat Zebua|Viktor Ndraha|Yasato Hulu|Hermanto Telaumbanua|Juiran Zebua|Yasato Hulu|Yasato Hulu|Juiran Zebua|Hermanto Telaumbanua|Obesokhi Tafonao|Berkat Selamat Zebua|Viktor Ndraha|Obesokhi Tafonao|Atonius Zalukhu|Viktor Ndraha|Hermanto Telaumbanua|Atonius Zalukhu|Yasato Hulu|Hermanto Telaumbanua|Obesokhi Tafonao|Juiran Zebua|Obesokhi Tafonao',
      'Hermanto Telaumbanua|Atonius Zalukhu|Juiran Zebua|Berkat Selamat Zebua|Obesokhi Tafonao|Obesokhi Tafonao|Juiran Zebua|Berkat Selamat Zebua|Obesokhi Tafonao|Atonius Zalukhu|Juiran Zebua|Hermanto Telaumbanua|Martur Zebua|Juiran Zebua|Atonius Zalukhu|Yasato Hulu|Viktor Ndraha|Obesokhi Tafonao|Viktor Ndraha|Berkat Selamat Zebua|Hermanto Telaumbanua|Atonius Zalukhu',
      'Obesokhi Tafonao|Yasato Hulu|Viktor Ndraha|Viktor Ndraha|Martur Zebua|Berkat Selamat Zebua|Hermanto Telaumbanua|Yasato Hulu|Atonius Zalukhu|Yasato Hulu|Obesokhi Tafonao|Berkat Selamat Zebua|Viktor Ndraha|Hermanto Telaumbanua|Martur Zebua|Obesokhi Tafonao|Martur Zebua|Hermanto Telaumbanua|Martur Zebua|Martur Zebua|Viktor Ndraha|Berkat Selamat Zebua'),
    row('Recloser FOA',
      'Yeriota Gea|Berkat Yusman Zebua|Lindung Simatupang|Agustinus Lawolo|Mei Syukur Waruwu|Berkat Yusman Zebua|Yeriota Gea|Yeriota Gea|Lindung Simatupang|Lindung Simatupang|Berkat Yusman Zebua|Berkat Telaumbanua|Lindung Simatupang|Berkat Yusman Zebua|Agustinus Lawolo|Yeriota Gea|Faefman Telaumbanua|Berkat Jaya Telaumbanua|Mei Syukur Waruwu|Berkat Jaya Telaumbanua|Berkat Jaya Telaumbanua|Agustinus Lawolo',
      'Fairman Waruwu|Mei Syukur Waruwu|Berkat Telaumbanua|Mei Syukur Waruwu|Lindung Simatupang|Agustinus Lawolo|Berkat Yusman Zebua|Berkat Yusman Zebua|Berkat Jaya Telaumbanua|Mei Syukur Waruwu|Mei Syukur Waruwu|Agustinus Lawolo|Berkat Telaumbanua|Yeriota Gea|Berkat Yusman Zebua|Fairman Waruwu|Fairman Waruwu|Agustinus Lawolo|Mei Syukur Waruwu|Agustinus Lawolo|Yeriota Gea|Mei Syukur Waruwu',
      'Berkat Telaumbanua|Fairman Waruwu|Yeriota Gea|Berkat Telaumbanua|Faefman Telaumbanua|Berkat Jaya Telaumbanua|Fairman Waruwu|Berkat Telaumbanua|Yeriota Gea|Agustinus Lawolo|Yeriota Gea|Faefman Telaumbanua|Fairman Waruwu|Berkat Yusman Zebua|Mei Syukur Waruwu|Fairman Waruwu|Fairman Waruwu|Yeriota Gea|Berkat Telaumbanua|Berkat Yusman Zebua|Faefman Telaumbanua|Berkat Yusman Zebua'),
    row('Recloser Gido',
      'Mei Syukur Waruwu|Faefman Telaumbanua|Fairman Waruwu|Berkat Yusman Zebua|Berkat Telaumbanua|Lindung Simatupang|Agustinus Lawolo|Fairman Waruwu|Faefman Telaumbanua|Faefman Telaumbanua|Berkat Jaya Telaumbanua|Mei Syukur Waruwu|Yeriota Gea|Agustinus Lawolo|Lindung Simatupang|Lindung Simatupang|Lindung Simatupang|Faefman Telaumbanua|Lindung Simatupang|Mei Syukur Waruwu|Lindung Simatupang|Lindung Simatupang',
      'Berkat Yusman Zebua|Lindung Simatupang|Mei Syukur Waruwu|Fairman Waruwu|Agustinus Lawolo|Mei Syukur Waruwu|Berkat Telaumbanua|Agustinus Lawolo|Fairman Waruwu|Berkat Jaya Telaumbanua|Fairman Waruwu|Berkat Yusman Zebua|Mei Syukur Waruwu|Fairman Waruwu|Mei Syukur Waruwu|Berkat Yusman Zebua|Mei Syukur Waruwu|Yeriota Gea|Faefman Telaumbanua|Faefman Telaumbanua|Mei Syukur Waruwu|Mei Syukur Waruwu',
      'Agustinus Lawolo|Yeriota Gea|Berkat Yusman Zebua|Lindung Simatupang|Yeriota Gea|Faefman Telaumbanua|Faefman Telaumbanua|Mei Syukur Waruwu|Berkat Yusman Zebua|Fairman Waruwu|Agustinus Lawolo|Lindung Simatupang|Agustinus Lawolo|Lindung Simatupang|Faefman Telaumbanua|Agustinus Lawolo|Berkat Jaya Telaumbanua|Agustinus Lawolo|Fairman Waruwu|Fairman Waruwu|Faefman Telaumbanua|Faefman Telaumbanua'),
    row('Recloser Idanogawo/LBS Air Panas',
      'Metodis Laoli|Ferianus Hia|Noverman Gulo|Samaaro Lafau|Tiarman Waruwu|Ferianus Hia|Abadi Telaumbanua|Metodis Laoli|Abadi Telaumbanua|Noverman Gulo|Samaaro Lafau|Noverman Gulo|Faasokhi Zai|Metodis Laoli|Faasokhi Zai|Abadi Telaumbanua|Noverman Gulo|Abadi Telaumbanua|Samaaro Lafau|Ferianus Hia|Tiarman Waruwu|Faasokhi Zai',
      'Tiarman Waruwu|Abadi Telaumbanua|Samaaro Lafau|Noverman Gulo|Faasokhi Zai|Faasokhi Zai|Prosetiaman Buaya|Tiarman Waruwu|Prosetiaman Buaya|Metodis Laoli|Abadi Telaumbanua|Samaaro Lafau|Abadi Telaumbanua|Tiarman Waruwu|Ferianus Hia|Metodis Laoli|Samaaro Lafau|Prosetiaman Buaya|Metodis Laoli|Noverman Gulo|Samaaro Lafau|Ferianus Hia',
      'Faasokhi Zai|Prosetiaman Buaya|Prosetiaman Buaya|Metodis Laoli|Noverman Gulo|Samaaro Lafau|Noverman Gulo|Samaaro Lafau|Ferianus Hia|Faasokhi Zai|Prosetiaman Buaya|Ferianus Hia|Samaaro Lafau|Noverman Gulo|Noverman Gulo|Tiarman Waruwu|Ferianus Hia|Faasokhi Zai|Tiarman Waruwu|Samaaro Lafau|Noverman Gulo|Metodis Laoli'),
    row('Recloser Olora/Hilihao',
      'Amrul Waruwu|Amrul Waruwu|Titus Giawa|Nofanolo Mendrofa|Tulus Dawolo|Indra Zai|Martinus Hulu|Amrul Waruwu|Darman Jaya Laoli|Titus Giawa|Darman Jaya Laoli|Martinus Hulu|Titus Giawa|Yantonius Lase|Nofanolo Mendrofa|Tulus Dawolo|Martinus Hulu|Amrul Waruwu|Eliyakin Tafonao|Tulus Dawolo|Darman Telaumbanua|Indra Zai',
      'Nofanolo Mendrofa|Nofanolo Mendrofa|Eliyakin Tafonao|Darman Jaya Laoli|Nofanolo Mendrofa|Darman Jaya Laoli|Tulus Dawolo|Nofanolo Mendrofa|Eliyakin Tafonao|Tulus Dawolo|Eliyakin Tafonao|Darman Telaumbanua|Tulus Dawolo|Tulus Dawolo|Eliyakin Tafonao|Tulus Dawolo|Eliyakin Tafonao|Nofanolo Mendrofa|Nofanolo Mendrofa|Eliyakin Tafonao|Tulus Dawolo|Eliyakin Tafonao',
      'Tulus Dawolo|Tulus Dawolo|Nofanolo Mendrofa|Martinus Hulu|Amrul Waruwu|Martinus Hulu|Darman Telaumbanua|Tulus Dawolo|Tulus Dawolo|Titus Giawa|Nofanolo Mendrofa|Amrul Waruwu|Darman Jaya Laoli|Nofanolo Mendrofa|Nofanolo Mendrofa|Eliyakin Tafonao|Tulus Dawolo|Eliyakin Tafonao|Nofanolo Mendrofa|Nofanolo Mendrofa|Eliyakin Tafonao|Tulus Dawolo'),
    row('Recloser Awaai/Bogali',
      'Meiman Pasrah Hulu|Ifan Deswanto Lase|Iman Susanto Laoli|Kasihnudin Telaumbanua|Meiman Pasrah Hulu|Jenius Gea|Meiman Hulu|Ifan Lase|Meiman Hulu|Ifan Lase|Tamsil Dawolo|Meiman Pasrah Hulu|Setiarman Zega|Meiman Hulu|Ifan Lase|Kasihnudin Telaumbanua|Martinus Harefa|Iman Laoli|Kasihnudin Telaumbanua|Martinus Harefa|Setiarman Zega|Ifan Lase',
      'Martinus Hulu|Iman Susanto Laoli|Tamsil Dawolo|Setiarman Zega|Martinus Harefa|Ifan Lase|Kasihnudin Telaumbanua|Tamsil Dawolo|Martinus Harefa|Kasihnudin Telaumbanua|Setiarman Zega|Ifan Lase|Meiman Pasrah Hulu|Ifan Lase|Kasihnudin Telaumbanua|Martinus Harefa|Iman Laoli|Kasihnudin Telaumbanua|Meiman Hulu|Tamsil Dawolo|Tamsil Dawolo|Setiarman Zega',
      'Jenius Gea|Tamsil Dawolo|Setiarman Zega|Ifan Deswanto Lase|Iman Susanto Laoli|Meiman Pasrah Hulu|Setiarman Zega|Kasihnudin Telaumbanua|Tamsil Dawolo|Iman Susanto Laoli|Martinus Hulu|Kasihnudin Telaumbanua|Tamsil Dawolo|Kasihnudin Telaumbanua|Setiarman Zega|Meiman Hulu|Kasihnudin Telaumbanua|Ifan Lase|Tamsil Dawolo|Kasihnudin Telaumbanua|Setiarman Zega|Meiman Hulu'),
    row('LBS Afulu',
      'Darwin Laoli|Oktavian Hulu|Yuliamansyah Dodi Nazara|Oktavian Hulu|Darwin Laoli|Onekhessi Lase|Anuwari Tafonao|Irsan Laoli|Ceramah Bugis|Herdiyanto|Yuliamansyah Dodi Nazara|Darwin Laoli|Oktavian Hulu|Ceramah Bugis|Yuliamansyah Dodi Nazara|Oktavian Hulu|Erman Aceh|Yuliamansyah Dodi Nazara|Herdiyanto|Darwin Laoli|Onekhessi Lase|Anuwari Tafonao',
      'Herdiyanto|Herdiyanto|Erman Aceh|Yuliamansyah Dodi Nazara|Herdiyanto|Yuliamansyah Dodi Nazara|Erman Aceh|Erman Aceh|Erman Aceh|Oktavian Hulu|Erman Aceh|Herdiyanto|Darwin Laoli|Darwin Laoli|Erman Aceh|Yuliamansyah Dodi Nazara|Herdiyanto|Erman Aceh|Darwin Laoli|Ferian Waruwu|Onekhessi Lase|Aperianto Gea',
      'Oktavian Hulu|Ceramah Bugis|Oktavian Hulu|Erman Aceh|Ceramah Bugis|Irsan Laoli|Herdiyanto|Ceramah Bugis|Oktavian Hulu|Darwin Laoli|Irsan Laoli|Ceramah Bugis|Yuliamansyah Dodi Nazara|Oktavian Hulu|Ceramah Bugis|Darwin Laoli|Oktavian Hulu|Ceramah Bugis|Irsan Laoli|Herdiyanto|Bobby Stober Zalukhu|Oktavian Hulu'),
    row('Recloser Lotu',
      'Liusman Hulu|Alvin Lase|Yamarius Zega|Feliks Zebua|Sri Niat Zega|Yamarius Zega|Liusman Hulu|Feliks Zebua|Liusman Hulu|Samuel Gulo|Feliks Zebua|Liusman Hulu|Feliks Zebua|Wellis Nazara|Yamarius Zega|Feliks Zebua|Wellis Nazara|Natalman Zega|Feliks Zebua|Sri Niat Zega|Yamarius Zega|Liusman Hulu',
      'Sri Niat Zega|Natalman Zebua|Samuel Gulo|Alvin Lase|Wellis Nazara|Wellis Nazara|Sri Niat Zega|Samuel Gulo|Wellis Nazara|Natalman Zebua|Alvin Lase|Sri Niat Zega|Alvin Lase|Yamarius Zega|Liusman Hulu|Samuel Gulo|Natalman Zega|Samuel Gulo|Alvin Lase|Yamarius Zega|Wellis Nazara|Feliks Zebua',
      'Feliks Zebua|Samuel Gulo|Wellis Nazara|Liusman Hulu|Alvin Lase|Natalman Zebua|Samuel Gulo|Alvin Lase|Sri Niat Zega|Yamarius Zega|Wellis Nazara|Alvin Lase|Samuel Gulo|Natalman Zebua|Sri Niat Zega|Alvin Lase|Liusman Hulu|Yamarius Zega|Wellis Nazara|Samuel Gulo|Alvin Lase|Natalman Zebua')
  ];
  const schedules = dates.map((date, i) => ({
    date,
    areas: areas.map(area => ({
      name: area.name,
      shifts: { Pagi: area.shifts.Pagi[i], Sore: area.shifts.Sore[i], Malam: area.shifts.Malam[i] }
    }))
  }));
  window.PIKET_DATA = { start: dates[0], end: dates[dates.length - 1], schedules };
  window.PIKET_DATA.validation = areas.flatMap(area => Object.entries(area.shifts)
    .filter(([, names]) => names.length !== dates.length)
    .map(([shift, names]) => `${area.name} ${shift}: ${names.length} nama, seharusnya ${dates.length}`));
})();


