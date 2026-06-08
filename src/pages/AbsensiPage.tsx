import Webcam from "react-webcam";
import React, { useState, useEffect, useRef } from 'react';
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonCard,
  IonItem,
  IonLabel,
  IonBadge,
  IonIcon,
  IonButton,
  IonFooter,
  IonSpinner,
  useIonViewWillEnter,
  useIonAlert,
  IonActionSheet,
  IonModal
} from '@ionic/react';
import {
  timeOutline,
  calendarOutline,
  cameraOutline,
  checkmarkCircle,
  locationOutline,
  logOutOutline,
  refreshOutline
} from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import './AbsensiStyle.css';
import { useHospital } from '../context/HospitalContext';
import { APP_CONFIG } from '../config/appConfig';
import { checkAttendanceReq } from '../lib/geoLocation';
import { getBiodataDanJadwal } from '../services/absensi';
import { formatDate, getCurrentTime } from '../helpers/date';
import { ABSEN_APOTEKER_JADWAL_DATANG, ABSEN_APOTEKER_JADWAL_PULANG, ABSEN_BIDAN_JADWAL_DATANG, ABSEN_BIDAN_JADWAL_PULANG, ABSEN_GIGI_JADWAL_DATANG, ABSEN_GIGI_JADWAL_PULANG, ABSEN_PERAWAT_JADWAL_DATANG, ABSEN_PERAWAT_JADWAL_PULANG, ABSEN_PETUGAS_LAINNYA_JADWAL_DATANG, ABSEN_PETUGAS_LAINNYA_JADWAL_PULANG, ABSEN_SEND_KETERANGAN_SPESIALIS, ABSEN_SPESIALIS_JADWAL_DATANG, ABSEN_SPESIALIS_JADWAL_PULANG, ABSEN_STAFF_JADWAL_DATANG, ABSEN_STAFF_JADWAL_PULANG, ABSEN_UMUM_JADWAL_DATANG, ABSEN_UMUM_JADWAL_PULANG } from "../constants/api";
import { base64ToBlob, putOpBasic } from "../lib/api";

interface TipeAbsenState {
  teks: string;
  warna: 'success' | 'primary' | 'medium' | 'danger' | 'warning';
  kd: string;
}

const AbsensiPage: React.FC = () => {
  const history = useHistory();
  const { user, config } = useHospital();
  const webcamRef = useRef<Webcam>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);

  const videoConstraints = {
    width: 300,
    height: 300,
    facingMode: "user" // Menggunakan kamera depan
  };

  const [currentTime, setCurrentTime] = useState<string>('');
  const [tipeAbsen, setTipeAbsen] = useState<TipeAbsenState>({ teks: 'Mendeteksi...', warna: 'medium', kd: '' });
  const [loading, setLoading] = useState<boolean>(false);
  const [isCheckingLocation, setIsCheckingLocation] = useState<boolean>(false);
  const [allowAttend, setAllowAttend] = useState(false);
  const [location, setLocation] = useState('');
  const [isInside, setIsInside] = useState(false);
  const [coordinates, setCoordinates] = useState('');
  const [jadwal, setJadwal] = useState<any[]>([]); // Atau sesuaikan dengan interface JadwalData
  const [biodata, setBiodata] = useState<any>(null);
  const [selectedJadwal, setSelectedJadwal] = useState<any>(null);
  const [showJadwalPicker, setShowJadwalPicker] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [absenResult, setAbsenResult] = useState<any>(null);
  const [presentAlert] = useIonAlert();


  const handleLogout = (): void => {
    localStorage.removeItem('user_nip');
    history.push('/login');
  };

  const getStatusWaktu = (jamAktual: string, jamJadwal: string, tipe: string) => {
    if (!jamAktual || !jamJadwal) return { teks: 'Tepat Waktu', warna: 'success' };

    const [aktualH, aktualM] = jamAktual.split(':').map(Number);
    const [jadwalH, jadwalM] = jamJadwal.split(':').map(Number);

    const totalMenitAktual = aktualH * 60 + aktualM;
    const totalMenitJadwal = jadwalH * 60 + jadwalM;
    const selisih = totalMenitAktual - totalMenitJadwal;

    if (tipe === 'masuk') {
      if (selisih > 0) return { teks: `Terlambat ${selisih} Menit`, warna: 'danger' };
      if (selisih < 0) return { teks: `Lebih Awal ${Math.abs(selisih)} Menit`, warna: 'success' };
      return { teks: 'Tepat Waktu', warna: 'success' };
    } else {
      // Logika Pulang
      if (selisih < 0) return { teks: `Pulang Cepat ${Math.abs(selisih)} Menit`, warna: 'warning' };
      if (selisih > 0) return { teks: `Lebih ${selisih} Menit`, warna: 'primary' };
      return { teks: 'Tepat Waktu', warna: 'success' };
    }
  };

  const sendAbsensi = async (imageSrc: string, keteranganTerlambat: string = ''): Promise<void> => {
    try {

      let tipeAbsenApi = '';
      const jenisPegawai = biodata.jenis_pegawai.toLowerCase();

      if (jenisPegawai === 'dokter gigi') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_GIGI_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_GIGI_JADWAL_PULANG;
        }
      }
      if (jenisPegawai === 'dokter umum') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_UMUM_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_UMUM_JADWAL_PULANG;
        }
      }
      if (jenisPegawai === 'perawat') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_PERAWAT_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_PERAWAT_JADWAL_PULANG;
        }
      }
      if (jenisPegawai === 'bidan') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_BIDAN_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_BIDAN_JADWAL_PULANG;
        }
      }
      if (jenisPegawai === 'dokter spesialis') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_SPESIALIS_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_SPESIALIS_JADWAL_PULANG;
        }
      }
      if (jenisPegawai === 'staff') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_STAFF_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_STAFF_JADWAL_PULANG;
        }
      }
      if (jenisPegawai === 'apoteker') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_APOTEKER_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_APOTEKER_JADWAL_PULANG;
        }
      }
      if (jenisPegawai === 'petugas medis lainnya') {
        if (tipeAbsen.kd === 'masuk') {
          tipeAbsenApi = ABSEN_PETUGAS_LAINNYA_JADWAL_DATANG;
        } else {
          tipeAbsenApi = ABSEN_PETUGAS_LAINNYA_JADWAL_PULANG;
        }
      }

      const currentTime = getCurrentTime();

      let values = { id: selectedJadwal.id };

      const formData = new FormData();
      const imageBlob = base64ToBlob(imageSrc);

      formData.append('foto', imageBlob, `${selectedJadwal.id}_${tipeAbsen.kd}.jpg`);

      let newValues = Object.assign({}, values);

      formData.append('data', JSON.stringify(newValues));
      console.log('Form Data:', formData);

      const absensi = await putOpBasic(tipeAbsenApi, formData, false);
      if (absensi.statusCode === 200) {

        if (keteranganTerlambat) {
          let apiPathKeterangan = '';
          if (jenisPegawai.includes('spesialis')) {
            apiPathKeterangan = ABSEN_SEND_KETERANGAN_SPESIALIS;
          }

          if (apiPathKeterangan) {
            const paramsKeterangan = {
              id: selectedJadwal.id,
              keterangan_absen: '',
              keterangan_terlambat: keteranganTerlambat
            };
            await putOpBasic(apiPathKeterangan, JSON.stringify(paramsKeterangan));
          }
        }

        setTimeout(() => {
          handleRefresh();
        }, 2000);

        setAbsenResult(absensi.response.data || absensi.response);
        setShowSuccess(true);
        setLoading(false);
      }

    } catch (error) {
      alert('Gagal mengirim absensi.');
    }
  }
  const handleKirimAbsen = async (): Promise<void> => {

    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    const imageSrc = webcamRef.current?.getScreenshot();

    if (imageSrc) {
      setCapturedImage(imageSrc); // Ganti kamera dengan hasil foto
      setIsCapturing(true);       // Matikan fungsi kamera
      setLoading(true);

      const jenisPegawai = biodata?.jenis_pegawai?.toLowerCase() || '';

      // Cek apakah pegawai spesialis/gigi dan apakah absen masuk
      const isSpesialis = jenisPegawai.includes('spesialis');
      const isMasuk = tipeAbsen.kd === 'masuk';

      // JIKA: Absen Masuk + Pegawai Spesialis/Gigi + Melewati Jam Jadwal
      if (isMasuk && isSpesialis && checkIsTerlambat(selectedJadwal?.mulai)) {

        // Tampilkan Alert Input Keterangan
        presentAlert({
          header: 'Informasi Keterlambatan',
          subHeader: 'Anda melewati jam jadwal masuk.',
          message: 'Mohon isi keterangan (contoh: visite, operasi, dll) sebelum mengirim absen.',
          backdropDismiss: false,
          inputs: [
            {
              name: 'keterangan_terlambat',
              type: 'textarea',
              placeholder: 'Tulis keterangan di sini...'
            }
          ],
          buttons: [
            {
              text: 'Batal',
              role: 'cancel',
              handler: () => {
                // Reset status jika dibatalkan
                setLoading(false);
                setIsCapturing(false);
                setCapturedImage(null);
              }
            },
            {
              text: 'Kirim Absen',
              handler: (alertData) => {
                if (!alertData.keterangan_terlambat || alertData.keterangan_terlambat.trim() === '') {
                  presentAlert({ header: 'Peringatan', message: 'Keterangan wajib diisi!', buttons: ['OK'] });
                  return false; // Mencegah alert tertutup jika kosong
                }

                // Lanjut eksekusi API dengan mengirimkan alasan
                sendAbsensi(imageSrc, alertData.keterangan_terlambat);
              }
            }
          ]
        });

      } else {
        // Jika tidak terlambat atau bukan spesialis, langsung eksekusi tanpa keterangan
        sendAbsensi(imageSrc, '');
      }
    }
  };

  // Logika untuk menampilkan inisial nama jika foto tidak ada
  const getInitialName = () => {
    return user?.nama_lengkap ? user.nama_lengkap.charAt(0).toUpperCase() : '+';
  }

  const checkIsTerlambat = (jamJadwal: string) => {
    if (!jamJadwal) return false;
    const now = new Date();
    const [jadwalH, jadwalM] = jamJadwal.split(':').map(Number);

    const menitSekarang = now.getHours() * 60 + now.getMinutes();
    const menitJadwal = jadwalH * 60 + jadwalM;

    return menitSekarang > menitJadwal;
  }

  const checkAttendReq = async () => {
    setIsInside(false);
    setIsCapturing(false);
    setCapturedImage(null);
    setIsCheckingLocation(true);
    setAllowAttend(false);
    setJadwal([]);

    try {
      const result = await checkAttendanceReq();
      const { status, gpsLat, gpsLon, locationName, specialNik = [] } = result;

      console.log(specialNik);

      // Cek apakah NIK ada di daftar spesial
      const nikExists = specialNik.some((item: { nik: string }) => item.nik === user?.nik);

      // Logika Gabungan: Diizinkan absen JIKA (berada di dalam radius RS) ATAU (masuk daftar pengecualian NIK)
      const isAllowed = status === 'inside' || nikExists;

      // Update state perizinan
      setIsInside(isAllowed);
      setAllowAttend(isAllowed);

      // Simpan koordinat dan nama lokasi persis seperti script lama Anda
      setLocation(locationName);
      setCoordinates(`${gpsLat}, ${gpsLon}`);

      if (isAllowed) {
        if (nikExists) {
          console.log('Akses khusus NIK aktif: Mem-bypass pengecekan radius RS.');
        }

        const nik = user?.nik || '';
        const dataResult = await getBiodataDanJadwal(nik);

        if (dataResult.success) {
          setBiodata(dataResult.biodata);

          if (dataResult.jadwals.length > 0) {
            setJadwal(dataResult.jadwals);
            setSelectedJadwal(dataResult.jadwals[0]);
            setAllowAttend(true);
            // const jadwalHariIni = dataResult.jadwals[0];

            // const isSudahDatang = !!jadwalHariIni.absen_datang;
            // const isSudahPulang = !!jadwalHariIni.absen_pulang;

            // if (isSudahDatang && isSudahPulang) {
            //   // Jika keduanya sudah terisi
            //   setTipeAbsen({ teks: 'Shift Selesai', warna: 'medium', kd: 'selesai' });
            // } else if (!isSudahDatang) {
            //   // Jika belum absen datang sama sekali
            //   setTipeAbsen({ teks: 'Siap Absen Datang', warna: 'success', kd: 'masuk' });
            // } else {
            //   // Jika sudah absen datang, tapi belum absen pulang
            //   setTipeAbsen({ teks: 'Siap Absen Pulang', warna: 'primary', kd: 'pulang' });
            // }

          } else {
            setAllowAttend(false);
            presentAlert({
              header: 'Tidak Ada Jadwal',
              message: 'Anda tidak memiliki jadwal kerja yang terdaftar untuk hari ini.',
              buttons: ['Tutup'],
            });
            setTipeAbsen({ teks: '', warna: 'medium', kd: '' });
          }
        } else {
          setAllowAttend(false);
          presentAlert({
            header: 'Gagal Memuat Data',
            message: dataResult.error || 'Terjadi kesalahan sistem.',
            buttons: ['Tutup'],
          });
        }
      } else {
        presentAlert({
          header: 'Di Luar Jangkauan',
          subHeader: 'Absensi tidak bisa dilakukan',
          message: `Lokasi Anda saat ini terdeteksi di luar area RS. Jarak absensi tidak valid.`,
          buttons: ['Mengerti'],
        });
        setTipeAbsen({ teks: '', warna: 'medium', kd: '' });
      }
    } catch (err) {
      console.error(err);
      presentAlert({
        header: 'Gagal Memeriksa Lokasi',
        message: 'Pastikan GPS Anda aktif dan perizinan lokasi browser telah diizinkan.',
        buttons: ['Coba Lagi'],
      });
    } finally {
      setIsCheckingLocation(false);
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await checkAttendReq(); // Memanggil ulang pengecekan
    setIsRefreshing(false);
  };

  useEffect(() => {
    const updateTime = (): void => {
      const opsi: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
      const tanggal: string = new Date().toLocaleDateString('id-ID', opsi);
      const jam: string = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      setCurrentTime(`${tanggal} | ${jam} WIB`);
    };

    updateTime();
    checkAttendReq();

    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedJadwal) {
      const isSudahDatang = !!selectedJadwal.absen_datang;
      const isSudahPulang = !!selectedJadwal.absen_pulang;

      if (isSudahDatang && isSudahPulang) {
        setTipeAbsen({ teks: 'Shift Selesai', warna: 'medium', kd: 'selesai' });
      } else if (!isSudahDatang) {
        setTipeAbsen({ teks: 'Siap Absen Datang', warna: 'success', kd: 'masuk' });
      } else {
        setTipeAbsen({ teks: 'Siap Absen Pulang', warna: 'primary', kd: 'pulang' });
      }
    }
  }, [selectedJadwal]);


  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        {/* <IonToolbar color={allowAttend ? 'primary' : 'danger'} className="medical-toolbar">
          <IonTitle>Absensi Pegawai</IonTitle>
          <IonButton slot="end" fill="clear" color="light" onClick={handleLogout}>
            <IonIcon icon={logOutOutline} />
          </IonButton>
        </IonToolbar> */}
        <IonToolbar color={allowAttend ? 'primary' : 'danger'} className="medical-toolbar">
          {/* Judul akan otomatis berada di tengah/samping logo dengan rapi */}
          <IonTitle style={{ fontWeight: 'bold' }}>RSUDAM - ABSENSI PEGAWAI</IonTitle>

          {/* Tombol-tombol di slot end */}
          <IonButton slot="end" fill="clear" color="light" onClick={checkAttendReq}>
            <IonIcon icon={refreshOutline} />
          </IonButton>
          <IonButton slot="end" fill="clear" color="light" onClick={handleLogout}>
            <IonIcon icon={logOutOutline} />
          </IonButton>
        </IonToolbar>
      </IonHeader>

      <IonContent class="medical-clean-bg">
        <div className="absensi-wrapper">

          {/* KARTU PROFIL & STATUS OTOMATIS */}
          <IonCard className="profile-card-premium">
            <IonItem lines="none" className="profile-item">

              {/* --- BAGIAN AVATAR YANG DIPERBARUI --- */}
              <div className="avatar-medical-circle" slot="start">
                {user?.foto_url ? (
                  <img
                    src={APP_CONFIG.MEDIA_URL + user.foto_url}
                    alt={`Foto ${user?.nama_lengkap}`}
                    style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <span className="plus-symbol">{getInitialName()}</span>
                )}
              </div>
              {/* ------------------------------------- */}

              <IonLabel>
                <h2 className="pegawai-nama">{user?.nama_lengkap}</h2>
                <p className="pegawai-nip">NIP: {user?.nip}</p>
              </IonLabel>
              <IonBadge color={tipeAbsen.warna} slot="end" className="status-badge">
                {tipeAbsen.teks}
              </IonBadge>
            </IonItem>

            <IonItem className="time-item">
              <IonIcon icon={timeOutline} slot="start" color="medium" />
              <IonLabel className="time-text">{currentTime}</IonLabel>
            </IonItem>

            <IonItem className="schedule-item">
              <IonIcon icon={calendarOutline} slot="start" color="medium" />
              <IonLabel>
                <p className="label-kecil">Jadwal Terpilih</p>
                {selectedJadwal ? (
                  <>
                    <h3 className="schedule-title">{selectedJadwal.layanan}</h3>
                    <p className="label-kecil">
                      {selectedJadwal.mulai} - {selectedJadwal.selesai} | {formatDate(selectedJadwal.tanggal)}
                    </p>

                    {/* Info Jam Absen Tercatat */}
                    <div style={{ marginTop: '8px' }}>
                      {selectedJadwal.absen_datang && (
                        <p className="label-kecil" style={{ color: '#2dd36f', fontWeight: 600, margin: '2px 0' }}>
                          <IonIcon icon={timeOutline} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                          Waktu Datang: {selectedJadwal.absen_datang} WIB
                        </p>
                      )}
                      {selectedJadwal.absen_pulang && (
                        <p className="label-kecil" style={{ color: '#eb445a', fontWeight: 600, margin: '2px 0' }}>
                          <IonIcon icon={timeOutline} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                          Waktu Pulang: {selectedJadwal.absen_pulang} WIB
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <h3 className="schedule-title">Tidak ada jadwal</h3>
                )}
              </IonLabel>

              {/* Tombol Ubah Jadwal akan muncul jika ada lebih dari 1 jadwal hari ini/kemarin */}
              {jadwal.length > 1 && (
                <IonButton fill="outline" size="small" color="primary" slot="end" onClick={() => setShowJadwalPicker(true)}>
                  Ubah
                </IonButton>
              )}
            </IonItem>
          </IonCard>

          {/* JENDELA PREVIEW KAMERA BIOMETRIK */}
          {(!isCheckingLocation && allowAttend && tipeAbsen.kd !== 'selesai') &&
            <div className="camera-biometric-viewport">
              <div className="camera-scanner-ring">
                {isCapturing && capturedImage ? (
                  /* Tampilkan hasil foto */
                  <img src={capturedImage} alt="Hasil Foto" className="webcam-preview" />
                ) : (
                  /* Tampilkan Live Webcam */
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    videoConstraints={{ facingMode: "user" }}
                    className="webcam-preview"
                    mirrored={true}
                  />
                )}
                <div className="face-guideline-overlay"></div>
              </div>
              <p className="camera-instruction-text">Harap posisikan wajah Anda di dalam lingkaran</p>
            </div>
          }
          {(!isCheckingLocation && allowAttend && tipeAbsen.kd === 'selesai') && (
            <div style={{ textAlign: 'center', padding: '30px 20px', background: '#f8f9fa', borderRadius: '16px', margin: '20px' }}>
              <IonIcon icon={checkmarkCircle} style={{ fontSize: '60px', color: '#2dd36f', marginBottom: '10px' }} />
              <h3 style={{ color: '#333', fontWeight: 'bold', margin: '0 0 5px 0' }}>Selesai</h3>
              <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>
                Anda telah melengkapi absensi datang dan pulang untuk shift ini. Selamat beristirahat!
              </p>
            </div>
          )}

        </div>
      </IonContent>

      <IonFooter className="ion-no-border medical-footer">
        <div className="realtime-status-bar">
          {biodata &&
            <span className="status-indicator-tag success">
              <IonIcon icon={checkmarkCircle} /> NIP Valid
            </span>
          }
          {isCheckingLocation ? (
            <span className="status-indicator-tag warning">
              <IonSpinner name="dots" style={{ width: '16px', height: '16px', marginRight: '5px' }} />
              Mencari Lokasi GPS...
            </span>
          ) : (
            <span className={`status-indicator-tag ${isInside ? 'info' : 'danger'}`}>
              <IonIcon icon={locationOutline} />
              {isInside ? 'Geofencing Active: Area RSUDAM' : 'Di Luar Area RS'}
            </span>
          )}
        </div>

        <div className="action-button-container">
          <IonButton
            expand="block"
            className="btn-capture-premium"
            onClick={handleKirimAbsen}
            disabled={loading || !allowAttend || tipeAbsen.kd === 'selesai'}
          >
            {loading ? (
              <IonSpinner name="crescent" color="light" />
            ) : (
              <>
                <IonIcon slot="start" icon={cameraOutline} />
                Ambil Foto & Kirim Absen
              </>
            )}
          </IonButton>
        </div>
      </IonFooter>
      <IonActionSheet
        isOpen={showJadwalPicker}
        onDidDismiss={() => setShowJadwalPicker(false)}
        header="Pilih Jadwal Shift"
        buttons={jadwal.map((item) => ({
          text: `${item.layanan || item.ruangan} (${item.mulai} - ${item.selesai})`,
          handler: () => {
            setSelectedJadwal(item);
          }
        }))}
      />
      <IonModal isOpen={showSuccess} className="success-modal">
        <div className="modal-content">
          <div className="icon-wrapper">
            <IonIcon icon={checkmarkCircle} className="success-icon" />
          </div>
          <h2>Sukses!</h2>
          <p>Absensi anda berhasil.</p>

          {absenResult && (() => {
            // Logika mandiri penentu jenis absen berdasarkan data API
            const isModalMasuk = !absenResult.absen_pulang;
            const jamAktual = isModalMasuk ? absenResult.absen_datang : absenResult.absen_pulang;
            const jamJadwal = isModalMasuk ? absenResult.mulai : absenResult.selesai;
            const tipeHitungan = isModalMasuk ? 'masuk' : 'pulang';

            // Hitung status waktu
            const statusWaktu = getStatusWaktu(jamAktual, jamJadwal, tipeHitungan);

            return (
              <>
                {/* Indikator Telat / Cepat */}
                <div className={`status-badge-large bg-${statusWaktu.warna}`}>
                  {statusWaktu.teks}
                </div>

                <div className="summary-box">
                  <div className="summary-item">
                    <span className="summary-label">Nama</span>
                    <span className="summary-value">{absenResult.staff?.nama_lengkap}</span>
                  </div>
                  <div className="summary-item">
                    <span className="summary-label">Shift / Layanan</span>
                    <span className="summary-value">{selectedJadwal?.layanan} ({absenResult.mulai} - {absenResult.selesai})</span>
                  </div>
                  <div className="summary-item">
                    <span className="summary-label">Lokasi Ruangan</span>
                    <span className="summary-value">{absenResult.ruangan}</span>
                  </div>

                  <div className="divider"></div>

                  <div className="summary-item highlight-time">
                    <span className="summary-label">Waktu Tercatat</span>
                    <span className="summary-value-large">
                      {jamAktual} WIB
                    </span>
                  </div>
                </div>
              </>
            );
          })()}

          <IonButton
            expand="block"
            className="traveloka-btn-primary"
            onClick={() => {
              setShowSuccess(false);
              handleRefresh(); // Refresh data dipanggil setelah modal ditutup
            }}
          >
            Selesai
          </IonButton>
        </div>
      </IonModal>
    </IonPage>
  );
};

export default AbsensiPage;