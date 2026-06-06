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
import { formatDate } from '../helpers/date';

interface TipeAbsenState {
  teks: string;
  warna: 'success' | 'primary' | 'medium' | 'danger' | 'warning';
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
  const [tipeAbsen, setTipeAbsen] = useState<TipeAbsenState>({ teks: 'Mendeteksi...', warna: 'medium' });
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
  const [presentAlert] = useIonAlert();


  const handleLogout = (): void => {
    localStorage.removeItem('user_nip');
    history.push('/login');
  };


  const handleKirimAbsen = (): void => {
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    const imageSrc = webcamRef.current?.getScreenshot();

    if (imageSrc) {
      setCapturedImage(imageSrc); // Ganti kamera dengan hasil foto
      setIsCapturing(true);       // Matikan fungsi kamera
      setLoading(true);

      try {

        setShowSuccess(true);


      } catch (error) {
        alert('Gagal mengirim absensi.');
      } finally {
        // 3. Reset kembali setelah selesai
        setTimeout(() => {
          setLoading(false);
          setIsCapturing(false);
          setCapturedImage(null); // Menghapus hasil foto, webcam otomatis aktif kembali
        }, 5000);

      }
    }
  };

  // Logika untuk menampilkan inisial nama jika foto tidak ada
  const getInitialName = () => {
    return user?.nama_lengkap ? user.nama_lengkap.charAt(0).toUpperCase() : '+';
  };

  const checkAttendReq = async () => {
    setIsInside(false);
    setIsCheckingLocation(true);
    setAllowAttend(false);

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
            const jadwalHariIni = dataResult.jadwals[0];

            if (!jadwalHariIni.absen_datang) {
              setTipeAbsen({ teks: 'Siap Absen Datang', warna: 'success' });
            } else {
              setTipeAbsen({ teks: 'Siap Absen Pulang', warna: 'primary' });
            }
          } else {
            setAllowAttend(false);
            presentAlert({
              header: 'Tidak Ada Jadwal',
              message: 'Anda tidak memiliki jadwal kerja yang terdaftar untuk hari ini.',
              buttons: ['Tutup'],
            });
            setTipeAbsen({ teks: '', warna: 'medium' });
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
        setTipeAbsen({ teks: '', warna: 'medium' });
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
                <p className="label-kecil">Jadwal Terdeteksi</p>
                {jadwal.length > 0 ? (
                  <>
                    <h3 className="schedule-title">{jadwal[0].layanan}</h3>
                    <p className="label-kecil">
                      {jadwal[0].mulai} - {jadwal[0].selesai} | {formatDate(jadwal[0].tanggal)}
                    </p>
                  </>
                ) : (
                  <h3 className="schedule-title">Tidak ada jadwal</h3>
                )}
              </IonLabel>
              {jadwal.length > 1 && (
                <IonButton
                  fill="outline"
                  size="small"
                  color="primary"
                  slot="end"
                  onClick={() => setShowJadwalPicker(true)}
                >
                  Ubah
                </IonButton>
              )}
            </IonItem>
          </IonCard>

          {/* JENDELA PREVIEW KAMERA BIOMETRIK */}
          {(!isCheckingLocation && allowAttend) &&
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
            disabled={loading || !allowAttend}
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
          text: `${item.layanan} (${item.mulai} - ${item.selesai})`,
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
          <p>Anda telah berhasil melakukan absensi.</p>

          <div className="summary-box">
            <p>Layanan: {selectedJadwal?.layanan}</p>
            <p>Waktu: {new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</p>
          </div>

          <IonButton
            expand="block"
            onClick={() => {
              setShowSuccess(false);
              handleRefresh();
            }}
          >
            Ok
          </IonButton>
        </div>
      </IonModal>
    </IonPage>
  );
};

export default AbsensiPage;