/* Nombor yang dikira daripada sumber. Pembaca boleh lihat kod setiap satu dalam Sumber. */

dash.calc('c_ytd', {
  title: 'Jualan & kutipan 2026 setakat ini',
  description: 'Jumlah Jan hingga bulan terakhir diisi, berbanding target RM16 juta dan bulan yang sama 2025.',
  inputs: ['sale_collection'],
  fn: (bulan) => {
    const sum = (rows, f) => rows.reduce((a, r) => a + (r[f] || 0), 0);
    const ada = bulan.filter((r) => r.jualan_2026 != null);
    const adaK = bulan.filter((r) => r.kutipan_2026 != null);
    const jualan = sum(ada, 'jualan_2026');
    const kutipan = sum(adaK, 'kutipan_2026');
    const targetTahun = sum(bulan, 'target_2026');
    const targetTodate = sum(ada, 'target_2026');
    const j25 = sum(ada, 'jualan_2025');
    const k25 = sum(adaK, 'kutipan_2025');
    const akhir = ada.length ? ada[ada.length - 1] : null;
    return [{
      bulan_akhir: akhir ? akhir.bulan : null,
      bulan_kutipan_akhir: adaK.length ? adaK[adaK.length - 1].bulan : null,
      jualan_ytd: jualan,
      target_tahun: targetTahun,
      target_todate: targetTodate,
      capai_todate_pct: targetTodate ? (jualan / targetTodate) * 100 : null,
      capai_tahun_pct: targetTahun ? (jualan / targetTahun) * 100 : null,
      baki_target: targetTahun - jualan,
      jualan_bulan_akhir: akhir ? akhir.jualan_2026 : null,
      target_bulan_akhir: akhir ? akhir.target_2026 : null,
      jualan_2025_sama: j25,
      growth_jualan_pct: j25 ? ((jualan - j25) / j25) * 100 : null,
      kutipan_ytd: kutipan,
      kutipan_2025_sama: k25,
      growth_kutipan_pct: k25 ? ((kutipan - k25) / k25) * 100 : null,
      kutipan_vs_jualan_pct: jualan ? (kutipan / jualan) * 100 : null,
    }];
  },
});

dash.calc('c_projek', {
  title: 'Ringkasan semua projek',
  description: 'Bilangan projek ikut status, nilai kontrak, baki belum dikutip, dan margin anggaran berbanding akhir (projek batal tidak dikira).',
  inputs: ['projek'],
  fn: (projek) => {
    const hidup = projek.filter((p) => p.status !== 'CANCELLED');
    const sum = (rows, f) => rows.reduce((a, r) => a + (r[f] || 0), 0);
    const count = (s) => projek.filter((p) => p.status === s).length;
    const kAsal = sum(hidup, 'kontrak_asal');
    const kSemasa = sum(hidup, 'kontrak_semasa');
    const gpAng = kAsal ? hidup.reduce((a, p) => a + (p.gp_anggaran || 0) * (p.kontrak_asal || 0), 0) / kAsal : null;
    const gpRm = sum(hidup, 'gp_rm');
    const gpAkhir = kSemasa ? (gpRm / kSemasa) * 100 : null;
    const bocor = hidup.reduce((a, p) => a + (p.beza_gp != null && p.kontrak_semasa ? (-p.beza_gp / 100) * p.kontrak_semasa : 0), 0);
    const lapuk = projek.filter((p) => p.status === 'ON PROGRESS' && (p.baki_tr || 0) <= 0 && (p.baki_sc || 0) <= 0).length;
    const rugi = hidup.filter((p) => p.gp_akhir != null && p.gp_akhir < 0).length;
    const rendah = hidup.filter((p) => p.gp_akhir != null && p.gp_akhir < 20 && p.status !== 'BELUM MULA').length;
    return [{
      jumlah: projek.length, aktif: count('ON PROGRESS'), serah_kunci: count('SERAH KUNCI'), belum_mula: count('BELUM MULA'), batal: count('CANCELLED'),
      kontrak_semasa: kSemasa, sudah_bayar: sum(hidup, 'sudah_bayar'), baki_tr: sum(hidup, 'baki_tr'), baki_sc: sum(hidup, 'baki_sc'),
      gp_anggaran_pct: gpAng, gp_akhir_pct: gpAkhir, beza_gp_pt: gpAng != null && gpAkhir != null ? gpAkhir - gpAng : null,
      gp_akhir_rm: gpRm, bocor_rm: bocor, status_lapuk: lapuk, projek_rugi: rugi, projek_gp_rendah: rendah,
    }];
  },
});

dash.calc('c_bocor', {
  title: 'Projek margin paling jatuh',
  description: '10 projek (kontrak lebih RM50k, tidak batal) dengan GP akhir paling jauh di bawah GP anggaran, dan anggaran RM yang hilang.',
  inputs: ['projek'],
  fn: (projek) => projek
    .filter((p) => p.status !== 'CANCELLED' && (p.kontrak_semasa || 0) > 50000 && p.beza_gp != null && p.beza_gp < 0)
    .map((p) => ({kod: p.kod, site: p.site, status: p.status, sc: p.sc, gp_anggaran: p.gp_anggaran, gp_akhir: p.gp_akhir, beza_gp: p.beza_gp,
      hilang_rm: (-p.beza_gp / 100) * p.kontrak_semasa}))
    .sort((a, b) => a.beza_gp - b.beza_gp)
    .slice(0, 10),
});

dash.calc('c_aktif', {
  title: 'Projek ON PROGRESS dan isunya',
  description: 'Setiap projek ON PROGRESS dalam Admin, dipadankan dengan laporan SS terakhir ikut kod site. Isu: tiada laporan, laporan lebih 14 hari, tarikh laporan salah, GP akhir bawah 20%, atau dah bayar penuh tapi status belum ditukar.',
  inputs: ['projek', 'laporan_ss'],
  fn: (projek, laporan) => {
    const ss = new Map(laporan.map((l) => [l.kod, l]));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const parse = (s) => {
      const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
    };
    const rank = {bad: 0, warn: 1, ok: 2};
    return projek.filter((p) => p.status === 'ON PROGRESS').map((p) => {
      const l = ss.get(p.kod);
      const tarikh = l ? parse(l.tarikh_laporan) : null;
      const hari = tarikh ? Math.round((today - tarikh) / 86400000) : null;
      const isu = [];
      let tahap = 'ok';
      const naik = (t) => { if (rank[t] < rank[tahap]) tahap = t; };
      if (!l || !tarikh) { isu.push('Tiada laporan SS'); naik('bad'); }
      else if (hari < 0) { isu.push('Tarikh laporan salah (' + l.tarikh_laporan + ')'); naik('warn'); }
      else if (hari > 30) { isu.push('Laporan terakhir ' + hari + ' hari lepas'); naik('bad'); }
      else if (hari > 14) { isu.push('Laporan terakhir ' + hari + ' hari lepas'); naik('warn'); }
      if (p.gp_akhir != null && p.gp_akhir < 15) { isu.push('GP akhir ' + p.gp_akhir.toFixed(1) + '%'); naik('bad'); }
      else if (p.gp_akhir != null && p.gp_akhir < 20) { isu.push('GP akhir ' + p.gp_akhir.toFixed(1) + '%'); naik('warn'); }
      if ((p.baki_tr || 0) <= 0 && (p.baki_sc || 0) <= 0) { isu.push('Dah bayar penuh, status masih ON PROGRESS'); naik('warn'); }
      return {kod: p.kod, site: p.site, pic: p.pic, sc: p.sc, peringkat: l ? l.peringkat : null, tarikh_laporan: l ? l.tarikh_laporan : null,
        hari: hari != null && hari >= 0 ? hari : null, baki_tr: p.baki_tr, gp_akhir: p.gp_akhir, tahap, isu: isu.join(' · ') || 'Tiada isu'};
    }).sort((a, b) => rank[a.tahap] - rank[b.tahap] || (b.hari || 0) - (a.hari || 0));
  },
});

dash.calc('c_ss', {
  title: 'Disiplin laporan site',
  description: 'Kiraan isu laporan SS bagi projek ON PROGRESS, dan laporan yang belum disemak atau tidak lulus.',
  inputs: ['c_aktif', 'laporan_ss'],
  fn: (aktif, laporan) => {
    const has = (re) => aktif.filter((a) => re.test(a.isu)).length;
    const sum = (f) => laporan.reduce((a, r) => a + (r[f] || 0), 0);
    return [{
      aktif: aktif.length,
      tiada_laporan: has(/Tiada laporan SS/),
      lewat: has(/Laporan terakhir/),
      tarikh_salah: has(/Tarikh laporan salah/),
      status_lapuk: has(/status masih ON PROGRESS/),
      merah: aktif.filter((a) => a.tahap === 'bad').length,
      menunggu_semakan: sum('menunggu_semakan'),
      tidak_lulus: sum('tidak_lulus'),
      perlu_betulkan: sum('perlu_betulkan'),
    }];
  },
});

dash.calc('c_ads', {
  title: 'Kos iklan berbanding lead dan signed',
  description: 'Kos iklan 2026 berbanding bajet bulan yang sama; kos setiap lead dikira hanya untuk bulan yang ada data lead.',
  inputs: ['kos_bulanan', 'corong'],
  fn: (kos, corong) => {
    const bulan = corong.filter((c) => c.bulan !== 'JUMLAH 2026');
    const jumlah = corong.find((c) => c.bulan === 'JUMLAH 2026') || {};
    const adaKos = kos.filter((k) => k.jumlah_ads != null);
    const ads = adaKos.reduce((a, k) => a + k.jumlah_ads, 0);
    const bajet = adaKos.reduce((a, k) => a + (k.bajet || 0), 0);
    let adsLead = 0, lead = 0, akhirLead = null;
    bulan.forEach((c, i) => {
      if (c.lead != null && kos[i] && kos[i].jumlah_ads != null) { adsLead += kos[i].jumlah_ads; lead += c.lead; akhirLead = c.bulan; }
    });
    const signed = jumlah.signed != null ? jumlah.signed : bulan.reduce((a, c) => a + (c.signed || 0), 0);
    return [{
      ads_ytd: ads, bajet_todate: bajet, baki_bajet: bajet - ads, guna_bajet_pct: bajet ? (ads / bajet) * 100 : null,
      lead_ytd: jumlah.lead, cpl: lead ? adsLead / lead : null, bulan_lead_akhir: akhirLead,
      signed_ytd: signed, kos_per_signed: signed ? ads / signed : null,
      booking_ytd: jumlah.booking, appt_ytd: jumlah.appointment,
    }];
  },
});

dash.calc('c_team', {
  title: 'Staf dan kenderaan',
  description: 'Bilangan staf bulan terakhir diisi berbanding Januari, pergerakan staf 2026, dan kenderaan aktif yang roadtax tamat dalam 60 hari.',
  inputs: ['hr', 'kereta'],
  fn: (hr, kereta) => {
    const ada = hr.filter((h) => h.staf != null);
    const akhir = ada[ada.length - 1] || {};
    const sum = (f) => hr.reduce((a, h) => a + (h[f] || 0), 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = kereta.filter((k) => {
      const m = String(k.roadtax_tamat).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (k.status !== 'AKTIF' || !m) return false;
      return (new Date(+m[3], +m[2] - 1, +m[1]) - today) / 86400000 <= 60;
    }).length;
    return [{
      bulan: akhir.bulan || null, staf_kini: akhir.staf, staf_jan: ada.length ? ada[0].staf : null,
      beza_staf: ada.length ? akhir.staf - ada[0].staf : null,
      baru_ytd: sum('baru'), berhenti_ytd: sum('berhenti'), ditamatkan_ytd: sum('ditamatkan'), intern_baru_ytd: sum('intern_baru'),
      kenderaan_aktif: kereta.filter((k) => k.status === 'AKTIF').length, roadtax_60hari: due,
    }];
  },
});

dash.calc('c_kereta', {
  title: 'Roadtax perlu diperbaharui',
  description: 'Kenderaan aktif yang roadtax sudah tamat atau tamat dalam 60 hari.',
  inputs: ['kereta'],
  fn: (kereta) => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return kereta.map((k) => {
      const m = String(k.roadtax_tamat).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      const hari = m ? Math.round((new Date(+m[3], +m[2] - 1, +m[1]) - today) / 86400000) : null;
      return {plat: k.plat, kenderaan: k.kenderaan, roadtax_tamat: k.roadtax_tamat, hari_lagi: hari, status: k.status};
    }).filter((k) => k.status === 'AKTIF' && k.hari_lagi != null && k.hari_lagi <= 60).sort((a, b) => a.hari_lagi - b.hari_lagi);
  },
});

dash.calc('c_status', {
  title: 'Lampu status setiap department',
  description: 'Hijau, kuning atau merah ikut had yang ditetapkan dalam Definisi di bawah halaman.',
  inputs: ['c_ytd', 'c_ads', 'kreatif', 'c_ss', 'c_projek', 'vo', 'akaun_dash', 'akaun_pnl', 'c_team'],
  fn: (ytd, ads, kreatif, ss, projek, vo, akaun, pnl, team) => {
    const y = ytd[0] || {}, a = ads[0] || {}, k = kreatif[0] || {}, s = ss[0] || {}, p = projek[0] || {}, t = team[0] || {};
    const item = (re) => { const r = akaun.find((x) => re.test(x.item)); return r ? r.nilai : null; };
    const beza = item(/^Beza kiraan pemegang/);
    const bulanPnl = pnl.filter((r) => r.sales != null).length;
    const tahap = (v, ok, warn, higherBetter) => v == null ? 'warn' : higherBetter ? (v >= ok ? 'ok' : v >= warn ? 'warn' : 'bad') : (v <= ok ? 'ok' : v <= warn ? 'warn' : 'bad');
    const opsIsu = (s.tiada_laporan || 0) + (s.lewat || 0);
    const adminIsu = (s.status_lapuk || 0) + vo.length;
    const r1 = (v) => v == null ? '—' : v.toFixed(1);
    let akaunTahap = tahap(Math.abs(beza || 0), 0, 50000, false);
    if (bulanPnl < 10 && akaunTahap === 'ok') akaunTahap = 'warn';
    return [
      {dept: 'Sales', status: tahap(y.capai_todate_pct, 95, 80, true), ringkas: r1(y.capai_todate_pct) + '% target setakat ' + (y.bulan_akhir || '—')},
      {dept: 'Marketing', status: tahap(a.guna_bajet_pct, 100, 110, false), ringkas: r1(a.guna_bajet_pct) + '% bajet iklan digunakan'},
      {dept: 'Creative', status: tahap(k.diisi_pct, 90, 70, true), ringkas: (k.diisi_pct == null ? '—' : k.diisi_pct) + '% slot content diisi (' + (k.bulan || '—') + ')'},
      {dept: 'Operation', status: tahap(opsIsu, 0, 5, false), ringkas: opsIsu + ' site tiada laporan atau lewat lebih 14 hari'},
      {dept: 'Admin', status: tahap(adminIsu, 0, 5, false), ringkas: (s.status_lapuk || 0) + ' status projek lapuk, ' + vo.length + ' V.O. tunggu harga SC'},
      {dept: 'Account', status: akaunTahap, ringkas: 'P&L ' + bulanPnl + ' bulan, beza lejar tunai RM' + Math.round(beza || 0).toLocaleString('en-US')},
      {dept: 'HR', status: tahap(-(t.beza_staf || 0), 0, 2, false), ringkas: (t.staf_kini == null ? '—' : t.staf_kini) + ' staf (' + (t.beza_staf > 0 ? '+' : '') + (t.beza_staf == null ? '—' : t.beza_staf) + ' sejak Jan)'},
    ];
  },
});

dash.calc('c_kumulatif', {
  title: 'Jualan, kutipan dan target terkumpul 2026',
  description: 'Jumlah terkumpul dari Januari hingga setiap bulan; bulan yang belum diisi dibiarkan kosong.',
  inputs: ['sale_collection'],
  fn: (bulan) => {
    let j = 0, k = 0, t = 0;
    return bulan.map((r) => {
      t += r.target_2026 || 0;
      if (r.jualan_2026 != null) j += r.jualan_2026;
      if (r.kutipan_2026 != null) k += r.kutipan_2026;
      return {bulan: r.bulan, jualan_kum: r.jualan_2026 != null ? j : null, kutipan_kum: r.kutipan_2026 != null ? k : null, target_kum: t};
    });
  },
});

dash.calc('c_status_projek', {
  title: 'Bilangan projek ikut status',
  description: 'Kiraan projek dalam ADMINISTRATION MASTER ikut lajur STATUS.',
  inputs: ['projek'],
  fn: (projek) => {
    const order = ['BELUM MULA', 'ON PROGRESS', 'SERAH KUNCI', 'CANCELLED'];
    const m = new Map();
    projek.forEach((p) => { const s = p.status || 'TIADA STATUS'; m.set(s, (m.get(s) || 0) + 1); });
    return [...m.entries()].map(([status, bil]) => ({status, bil}))
      .sort((a, b) => ((order.indexOf(a.status) + 1) || 99) - ((order.indexOf(b.status) + 1) || 99));
  },
});

dash.calc('c_hari', {
  title: 'Projek ON PROGRESS ikut umur laporan SS',
  description: 'Bilangan projek ON PROGRESS ikut berapa hari sejak laporan SS terakhir.',
  inputs: ['c_aktif'],
  fn: (aktif) => {
    const b = [['0–7 hari', 0], ['8–14 hari', 0], ['15–30 hari', 0], ['Lebih 30 hari', 0], ['Tarikh salah', 0], ['Tiada laporan', 0]];
    aktif.forEach((a) => {
      let i;
      if (/Tiada laporan SS/.test(a.isu)) i = 5;
      else if (/Tarikh laporan salah/.test(a.isu)) i = 4;
      else if (a.hari == null) i = 5;
      else i = a.hari <= 7 ? 0 : a.hari <= 14 ? 1 : a.hari <= 30 ? 2 : 3;
      b[i][1]++;
    });
    return b.map(([julat, bil]) => ({julat, bil, tahap: julat === '0–7 hari' || julat === '8–14 hari' ? 'ok' : julat === '15–30 hari' || julat === 'Tarikh salah' ? 'warn' : 'bad'}));
  },
});
