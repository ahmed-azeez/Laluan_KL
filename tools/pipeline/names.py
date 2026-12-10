import json
M=json.load(open('markers.json'))
# fix KJ Putra Heights (misclassified into KTM2)
ph=[m for m in M['KTM2'] if abs(m[0]-391)<3][0]
M['KTM2'].remove(ph); M['KJ'].insert(0,ph)
i=[j for j,m in enumerate(M['KG']) if abs(m[1]-666)<2][0]; M['KG'].insert(i,[310.26,699.09])
# PY tail sort
py=M['PY']; tail=[m for m in py if abs(m[0]-310)<2]; head=[m for m in py if abs(m[0]-310)>=2]
M['PY']=head+sorted(tail,key=lambda m:m[1])
N={
'KTM1':"Pulau Sebang|Rembau|Sungai Gadut|Senawang|Seremban|Tiroi|Labu|Nilai|Batang Benar|Bangi|UKM|Kajang 2|Kajang|Serdang|Bandar Tasik Selatan|Salak Selatan (KTM)|Seputeh|Mid Valley|KL Sentral|Kuala Lumpur|Bank Negara|Putra|Sentul (KTM)|Batu Kentonmen|Kampung Batu|Taman Wahyu|Batu Caves",
'KTM2':"Pelabuhan Klang|Jalan Kastam|Kampung Raja Uda|Teluk Gadong|Teluk Pulai|Klang|Bukit Badak|Padang Jawa|Shah Alam|Batu Tiga|Subang Jaya|Setia Jaya|Seri Setia|Kampung Dato Harun|Jalan Templer|Petaling|Pantai Dalam|Angkasapuri|Abdullah Hukum|KL Sentral|Kuala Lumpur|Bank Negara|Putra|Segambut|Kepong|Kepong Sentral|Sungai Buloh|Kuang|Rawang|Serendah|Batang Kali|Rasa|Kuala Kubu Bharu|Tanjung Malim",
'AG':"Sentul Timur|Sentul|Titiwangsa|PWTC|Sultan Ismail|Bandaraya|Masjid Jamek|Plaza Rakyat|Hang Tuah|Pudu|Chan Sow Lin|Miharja|Maluri|Pandan Jaya|Pandan Indah|Cempaka|Cahaya|Ampang",
'SP':"Putra Heights|Puchong Prima|Puchong Perdana|Bandar Puteri|Taman Perindustrian Puchong|Pusat Bandar Puchong|IOI Puchong Jaya|Kinrara BK5|Alam Sutera|Muhibbah|Awan Besar|Sri Petaling|Bukit Jalil|Sungai Besi|Bandar Tasik Selatan|Bandar Tun Razak|Salak Selatan|Cheras|Chan Sow Lin|Pudu|Hang Tuah|Plaza Rakyat|Masjid Jamek|Bandaraya|Sultan Ismail|PWTC|Titiwangsa|Sentul|Sentul Timur",
'KJ':"Putra Heights|Subang Alam|Alam Megah|USJ 21|Wawasan|Taipan|USJ 7|SS 18|SS 15|Subang Jaya|Glenmarie|Ara Damansara|Lembah Subang|Kelana Jaya|Taman Bahagia|Taman Paramount|Asia Jaya|Taman Jaya|Universiti|Kerinchi|Abdullah Hukum|Bangsar|KL Sentral|Pasar Seni|Masjid Jamek|Dang Wangi|Kampung Baru|KLCC|Ampang Park|Damai|Dato' Keramat|Jelatek|Setiawangsa|Sri Rampai|Wangsa Maju|Taman Melati|Gombak",
'KE':"KLIA T2|KLIA T1|KL Sentral",
'KT':"KLIA T2|KLIA T1|Salak Tinggi|Putrajaya Sentral|Bandar Tasik Selatan|KL Sentral",
'MR':"KL Sentral|Tun Sambanthan|Maharajalela|Hang Tuah|Imbi|Bukit Bintang|Raja Chulan|Bukit Nanas|Medan Tuanku|Chow Kit|Titiwangsa",
'KG':"Kajang|Stadium Kajang|Sungai Jernih|Bukit Dukung|Batu 11 Cheras|Bandar Tun Hussein Onn|Sri Raya|Taman Suntex|Taman Connaught|Taman Mutiara|Taman Midah|Taman Pertama|Maluri|Cochrane|Tun Razak Exchange (TRX)|Bukit Bintang|Merdeka|Pasar Seni|Muzium Negara|Semantan|Pusat Bandar Damansara|Phileo Damansara|Taman Tun Dr Ismail|Bandar Utama|Mutiara Damansara|Surian|Kota Damansara|Kwasa Sentral|Kwasa Damansara",
'SKY':"Terminal Skypark|Subang Jaya|KL Sentral",
'SA':"Johan Setia|Bandar Bukit Tinggi|Klang Jaya|Seri Andalas|Taman Selatan|Jambatan Kota|Jalan Meru|Pasar Klang|Bandar Baru Klang|Seksyen 7 Shah Alam|UiTM Shah Alam|Dato' Menteri|Stadium Shah Alam|Glenmarie 2|Glenmarie|Subang|Damansara Idaman|BU 11|Kayu Ara|Bandar Utama",
'PY':"Putrajaya Sentral|Cyberjaya City Centre|Cyberjaya Utara|16 Sierra|Putra Permai|Taman Equine|UPM|Serdang Jaya|Serdang Raya Selatan|Serdang Raya Utara|Sungai Besi|Taman Naga Emas|Kuchai|Chan Sow Lin|Tun Razak Exchange (TRX)|Conlay|Persiaran KLCC|Ampang Park|Raja Uda|Hospital Kuala Lumpur|Titiwangsa|Sentul Barat|Jalan Ipoh|Kentonmen|Kampung Batu|Sri Delima|Jinjang|Kepong Baru|Metro Prima|Sri Damansara Timur|Sri Damansara Sentral|Sri Damansara Barat|Damansara Damai|Sungai Buloh|Kampung Selamat|Kwasa Damansara",
'BRT':"USJ 7|South Quay-USJ 1|SunU-Monash|SunMed|Sunway Lagoon|Mentari|Sunway-Setia Jaya",
}
R={}
for k,v in N.items():
    names=v.split('|')
    print(k,len(names),len(M[k]))
    R[k]=list(zip(names,M[k]))
json.dump(R,open('named.json','w'),indent=0)
