/* Loader: setiap satu tukar jawapan Google Sheets (values) kepada baris. */

dash.loader('sale_collection', {
  description: 'Baca bahagian A (jualan), C (target bulanan) dan D (kutipan) dalam tab SALE & COLLECTION, satu baris setiap bulan.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const find = (p) => v.findIndex((r) => r && r[0] && String(r[0]).toUpperCase().startsWith(p));
    const iA = find('A. SALE'), iC = find('C. TARGET BULANAN'), iD = find('D. KUTIPAN');
    if (iA < 0 || iC < 0 || iD < 0) throw new Error('Tak jumpa bahagian A, C atau D dalam tab SALE & COLLECTION');
    const hA = v[iA + 1] || [], hD = v[iD + 1] || [];
    const c25 = hA.indexOf('2025'), c26 = hA.indexOf('2026');
    const k25 = hD.indexOf('2025 Jumlah'), k26 = hD.indexOf('2026 Jumlah');
    const pick = (start, m) => {
      for (let i = start; i < start + 14 && i < v.length; i++) if (v[i] && String(v[i][0]).trim().toUpperCase() === m) return v[i];
      return [];
    };
    const months = ['JAN', 'FEB', 'MAC', 'APR', 'MEI', 'JUN', 'JUL', 'OGOS', 'SEP', 'OKT', 'NOV', 'DIS'];
    const rows = months.map((m, i) => {
      const ra = pick(iA + 2, m), rc = pick(iC + 2, m), rd = pick(iD + 2, m);
      return {bulan: m, no: i + 1, jualan_2025: num(ra[c25]), jualan_2026: num(ra[c26]), target_2026: num(rc[1]),
        kutipan_2025: k25 < 0 ? null : num(rd[k25]), kutipan_2026: k26 < 0 ? null : num(rd[k26])};
    });
    return {data: rows, columns: ['bulan', 'no', 'jualan_2025', 'jualan_2026', 'target_2026', 'kutipan_2025', 'kutipan_2026']};
  },
});

dash.loader('akaun_dash', {
  description: 'Setiap baris tab DASHBOARD (ACCOUNT MASTER) yang ada label dan nilai menjadi satu baris: item, nilai, nota.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const rows = v.filter((r) => r && r[0] && r[1] != null && String(r[1]).trim() !== '')
      .map((r) => ({item: String(r[0]).trim(), nilai: num(r[1]), teks: String(r[1]), nota: r[2] ? String(r[2]) : ''}));
    return {data: rows, columns: ['item', 'nilai', 'teks', 'nota']};
  },
});

dash.loader('akaun_pnl', {
  description: 'Jadual "DATA CARTA: PNL BULANAN 2026" dalam tab DASHBOARD (ACCOUNT MASTER): satu baris setiap bulan.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const h = v.findIndex((r) => r && String(r[0]).trim() === 'Bulan');
    if (h < 0) throw new Error('Tak jumpa jadual PNL bulanan (lajur "Bulan")');
    const rows = v.slice(h + 1).filter((r) => r && r[0]).map((r) => ({bulan: String(r[0]).trim(), sales: num(r[1]), cogs: num(r[2]), net_profit: num(r[3])}));
    return {data: rows, columns: ['bulan', 'sales', 'cogs', 'net_profit']};
  },
});

dash.loader('projek', {
  description: 'Tab SUMMARY (ADMINISTRATION MASTER): satu baris setiap projek A/R. Nama klien tidak dibawa.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const t = (s) => (s == null ? '' : String(s).trim());
    const rows = v.filter((r) => r && /^[AR]\d/.test(t(r[0]))).map((r) => ({
      kod: t(r[0]), site: t(r[1]), sc: t(r[3]), pic: t(r[4]), status: t(r[5]).toUpperCase(),
      tarikh_sign: t(r[7]), tarikh_mula: t(r[8]), tarikh_serah: t(r[9]), jenis: t(r[12]),
      kontrak_asal: num(r[13]), kontrak_semasa: num(r[14]), sudah_bayar: num(r[15]), baki_tr: num(r[16]),
      sc_asal: num(r[17]), sc_semasa: num(r[18]), baki_sc: num(r[21]), kos_bie: num(r[27]),
      gp_anggaran: num(r[28]), gp_akhir: num(r[29]), beza_gp: num(r[30]), gp_rm: num(r[31]),
    }));
    if (!rows.length) throw new Error('Tiada baris projek dalam tab SUMMARY');
    return {data: rows, columns: ['kod', 'site', 'sc', 'pic', 'status', 'tarikh_sign', 'tarikh_mula', 'tarikh_serah', 'jenis', 'kontrak_asal', 'kontrak_semasa', 'sudah_bayar', 'baki_tr', 'sc_asal', 'sc_semasa', 'baki_sc', 'kos_bie', 'gp_anggaran', 'gp_akhir', 'beza_gp', 'gp_rm']};
  },
});

dash.loader('laporan_ss', {
  description: 'Tab SUMMARY (REPORT SITE - SS): satu baris setiap site dengan laporan SS terakhir.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const t = (s) => (s == null ? '' : String(s).trim());
    const rows = v.filter((r) => r && /^[AR]\d/.test(t(r[0]))).map((r) => ({
      kod: t(r[0]), site: t(r[1]), ss: t(r[2]), subcon: t(r[3]), peringkat: t(r[4]), tarikh_laporan: t(r[5]),
      hari: num(r[6]), dilapor: t(r[7]), tidak_lulus: num(r[8]), menunggu_semakan: num(r[9]), perlu_betulkan: num(r[10]),
    }));
    return {data: rows, columns: ['kod', 'site', 'ss', 'subcon', 'peringkat', 'tarikh_laporan', 'hari', 'dilapor', 'tidak_lulus', 'menunggu_semakan', 'perlu_betulkan']};
  },
});

dash.loader('corong', {
  description: 'Tab CONVERSION 2026 (SALE MASTER DASHBOARD), ringkasan team: satu baris setiap bulan dan satu baris JUMLAH 2026.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const ok = ['JANUARI', 'FEBRUARI', 'MAC', 'APRIL', 'MEI', 'JUN', 'JULAI', 'OGOS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DISEMBER', 'JUMLAH 2026'];
    const rows = v.filter((r) => r && ok.includes(String(r[0]).trim().toUpperCase())).map((r) => ({
      bulan: String(r[0]).trim().toUpperCase(), lead: num(r[1]), boleh_proses: num(r[2]), appointment: num(r[3]), booking: num(r[4]), signed: num(r[5]),
    }));
    return {data: rows, columns: ['bulan', 'lead', 'boleh_proses', 'appointment', 'booking', 'signed']};
  },
});

dash.loader('jualan_sales', {
  description: 'Bahagian 3 tab DASHBOARD 2026 (SALE MASTER DASHBOARD): jualan 2026 setiap sales dan team.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const h = v.findIndex((r) => r && String(r[0]).trim() === 'SALES');
    if (h < 0) throw new Error('Tak jumpa jadual jualan setiap sales');
    const rows = [];
    for (let i = h + 1; i < v.length; i++) {
      const r = v[i]; if (!r || !r[0]) break;
      rows.push({sales: String(r[0]).trim(), jualan: num(r[1]), signed: num(r[2]), purata: num(r[3]), bahagian_pct: num(r[4]), sasaran: num(r[5]), capai_pct: num(r[6]), bulan_capai_kpi: num(r[7]), kedudukan: num(r[8])});
    }
    return {data: rows, columns: ['sales', 'jualan', 'signed', 'purata', 'bahagian_pct', 'sasaran', 'capai_pct', 'bulan_capai_kpi', 'kedudukan']};
  },
});

dash.loader('bulan_ini', {
  description: 'Bahagian 2 tab DASHBOARD 2026 (SALE MASTER DASHBOARD): prestasi bulan semasa setiap sales.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const title = v.find((r) => r && /BULAN INI/i.test(String(r[0] || ''))) || [''];
    const bulan = String(title[0]).split(':').pop().trim();
    const h = v.findIndex((r) => r && String(r[0]).trim() === 'SALES');
    if (h < 0) throw new Error('Tak jumpa jadual prestasi bulan ini');
    const rows = [];
    for (let i = h + 1; i < v.length; i++) {
      const r = v[i]; if (!r || !r[0]) break;
      rows.push({sales: String(r[0]).trim(), bulan, jualan: num(r[1]), sasaran: num(r[2]), capai_pct: num(r[3]), baki: num(r[4]), booking: num(r[7]), signed: num(r[8])});
    }
    return {data: rows, columns: ['sales', 'bulan', 'jualan', 'sasaran', 'capai_pct', 'baki', 'booking', 'signed']};
  },
});

dash.loader('kos_bulanan', {
  description: 'Pecahan bulanan kos iklan (FB, TT, Google, jumlah) dalam tab REPORT (MARKETING COST - CC HANNI), satu baris setiap bulan.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const h = v.findIndex((r) => r && /^PERKARA/i.test(String(r[0] || '')));
    if (h < 0) throw new Error('Tak jumpa jadual pecahan bulanan');
    const months = v[h].slice(1);
    const get = (label) => v.find((r, i) => i > h && r && String(r[0]).trim().toUpperCase() === label) || [];
    const fb = get('FB ADS'), tt = get('TT ADS'), gg = get('GOOGLE ADS'), jm = get('JUMLAH ADS'), bj = get('BAJET ADS');
    const rows = months.map((m, i) => ({bulan: String(m), no: i + 1, fb: num(fb[i + 1]), tt: num(tt[i + 1]), google: num(gg[i + 1]), jumlah_ads: num(jm[i + 1]), bajet: num(bj[i + 1])}));
    return {data: rows, columns: ['bulan', 'no', 'fb', 'tt', 'google', 'jumlah_ads', 'bajet']};
  },
});

dash.loader('kos_ringkas', {
  description: 'Ringkasan setahun dalam tab REPORT (MARKETING COST - CC HANNI): jumlah marketing, jumlah ads, bajet ads.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      let neg = false; if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
      s = s.replace(/RM|%|,|\s/g, ''); if (s.startsWith('-')) { neg = !neg; s = s.slice(1); }
      const n = parseFloat(s); return isNaN(n) ? null : (neg ? -n : n);
    };
    const h = v.findIndex((r) => r && r.some((c) => /JUMLAH ADS/i.test(String(c))));
    if (h < 0 || !v[h + 1]) throw new Error('Tak jumpa ringkasan kos marketing');
    const head = v[h], val = v[h + 1];
    const col = (re) => head.findIndex((c) => re.test(String(c)));
    const info = v.find((r) => r && /Transaksi terkini/i.test(String(r[0] || ''))) || [''];
    const terkini = (String(info[0]).match(/Transaksi terkini:\s*([0-9/]+)/i) || [])[1] || '';
    return {data: [{jumlah_marketing: num(val[col(/JUMLAH MARKETING/i)]), jumlah_ads: num(val[col(/JUMLAH ADS/i)]), bajet_ads: num(val[col(/BAJET ADS/i)]), purata_ads_sebulan: num(val[col(/PURATA ADS/i)]), belum_bayar: num(val[col(/BELUM BAYAR/i)]), transaksi_terkini: terkini}],
      columns: ['jumlah_marketing', 'jumlah_ads', 'bajet_ads', 'purata_ads_sebulan', 'belum_bayar', 'transaksi_terkini']};
  },
});

dash.loader('hr', {
  description: 'Tab HR MONTHLY DASHBOARD diterbalikkan: satu baris setiap bulan.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      const n = parseFloat(s.replace(/,/g, '')); return isNaN(n) ? null : n;
    };
    const head = v[0] || [];
    const get = (re) => v.find((r) => r && re.test(String(r[0] || ''))) || [];
    const st = get(/^Total Manpower/i), nh = get(/^New Hire/i), rs = get(/^Resignation/i), tm = get(/^Termination/i), ei = get(/^End of Internship/i), pb = get(/^Probation/i), ni = get(/^New Intern/i);
    const rows = head.slice(1).map((b, i) => ({bulan: String(b), no: i + 1, staf: num(st[i + 1]), baru: num(nh[i + 1]), berhenti: num(rs[i + 1]), ditamatkan: num(tm[i + 1]), tamat_intern: num(ei[i + 1]), probation: num(pb[i + 1]), intern_baru: num(ni[i + 1])}));
    return {data: rows, columns: ['bulan', 'no', 'staf', 'baru', 'berhenti', 'ditamatkan', 'tamat_intern', 'probation', 'intern_baru']};
  },
});

dash.loader('kereta', {
  description: 'Senarai kenderaan syarikat dengan tarikh tamat roadtax. Nama pemilik tidak dibawa.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const rows = v.filter((r) => r && r[1] && String(r[1]).trim() && String(r[1]).trim().toUpperCase() !== 'NO PLATE')
      .map((r) => ({kenderaan: String(r[0] || '').trim(), plat: String(r[1]).trim(), roadtax_tamat: String(r[2] || '').trim(), status: String(r[5] || '').trim().toUpperCase() === 'SOLD' ? 'DIJUAL' : 'AKTIF'}));
    return {data: rows, columns: ['kenderaan', 'plat', 'roadtax_tamat', 'status']};
  },
});

dash.loader('kreatif', {
  description: 'Ringkasan bulan dalam tab Summary (MARKETING MASTER): slot, content diisi, % diisi, published.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-' || s === '—') return null;
      const n = parseFloat(s.replace(/[,%\s]/g, '')); return isNaN(n) ? null : n;
    };
    const t = String((v[0] || [''])[0] || '');
    const bulan = t.includes('—') ? t.split('—').pop().trim() : t;
    const h = v[1] || [], r = v[2] || [];
    const col = (re) => h.findIndex((c) => re.test(String(c)));
    return {data: [{bulan, slot: num(r[col(/^SLOT$/i)]), diisi: num(r[col(/CONTENT DIISI/i)]), diisi_pct: num(r[col(/% DIISI/i)]), kosong: num(r[col(/SLOT KOSONG/i)]), belum_format: num(r[col(/BELUM PILIH/i)]), published: num(r[col(/PUBLISHED/i)])}],
      columns: ['bulan', 'slot', 'diisi', 'diisi_pct', 'kosong', 'belum_format', 'published']};
  },
});

dash.loader('ops', {
  description: 'Tab DASHBOARD (OPERATION REPORT): setiap pasangan label dan nilai menjadi satu baris, dengan bahagian dan nota tarikh data.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const t = (s) => (s == null ? '' : String(s).trim());
    const rows = [];
    const info = v[1] || [];
    const bd = info.findIndex((c) => /Bulan dipaparkan/i.test(t(c)));
    rows.push({bahagian: 'info', item: 'Bulan dipaparkan', nilai: null, teks: bd >= 0 ? t(info[bd + 1]) : ''});
    rows.push({bahagian: 'info', item: 'Nota data', nilai: null, teks: t(info.find((c) => /setakat/i.test(t(c))) || '')});
    const names = {1: ['site_ss', 'site_flow'], 4: ['subcon', 'subcon'], 7: ['jenis', 'agreement'], 10: ['progress', 'action']};
    const split = v.findIndex((r) => r && t(r[1]) === 'SITE FLOW');
    v.forEach((r, i) => {
      if (!r || i < 5) return;
      [1, 4, 7, 10].forEach((c) => {
        const label = t(r[c]), val = t(r[c + 1]);
        if (!label || val === '' || val === 'SITE' || isNaN(Number(val.replace(/,/g, '')))) return;
        rows.push({bahagian: names[c][split >= 0 && i >= split ? 1 : 0], item: label, nilai: Number(val.replace(/,/g, '')), teks: val});
      });
    });
    const label = {site_ss: 'Site aktif ikut SS', progress: 'Peringkat projek', site_flow: 'Site flow', agreement: 'Agreement & stok', subcon: 'Subcon', jenis: 'Jenis & wiring', action: 'Tindakan ikut orang'};
    const order = Object.keys(label);
    const infoRows = rows.filter((r) => r.bahagian === 'info');
    const rest = rows.filter((r) => r.bahagian !== 'info').sort((a, b) => order.indexOf(a.bahagian) - order.indexOf(b.bahagian));
    rest.forEach((r) => { r.bahagian = label[r.bahagian] || r.bahagian; });
    return {data: infoRows.concat(rest), columns: ['bahagian', 'item', 'nilai', 'teks']};
  },
});

dash.loader('vo', {
  description: 'Tab VO PENDING (ADMINISTRATION MASTER): V.O. yang masih menunggu harga SC.',
  fn: ({answer}) => {
    let a = answer;
    if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { throw new Error(a.slice(0, 300)); } }
    if (a && a.error) throw new Error(a.error.message || String(a.error));
    if (a && a.content && !a.values) a = a.content;
    const v = (a && a.values) || [];
    const num = (s) => {
      if (s == null) return null; s = String(s).trim();
      if (!s || s === '-') return null;
      const n = parseFloat(s.replace(/[,\s]|RM/g, '')); return isNaN(n) ? null : n;
    };
    const t = (s) => (s == null ? '' : String(s).trim());
    const rows = v.filter((r) => r && /^[AR]\d/.test(t(r[0]))).map((r, i) => ({no: i + 1, kod: t(r[0]), site: t(r[1]), sc: t(r[2]), jenis: t(r[3]), keterangan: t(r[4]).replace(/\s+/g, ' ').slice(0, 120), harga_tr: num(r[5])}));
    return {data: rows, columns: ['no', 'kod', 'site', 'sc', 'jenis', 'keterangan', 'harga_tr']};
  },
});
