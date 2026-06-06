import React, { useState } from 'react';
import {
  IonPage,
  IonContent,
  IonCard,
  IonCardContent,
  IonInput,
  IonButton,
  IonText,
  IonIcon,
  IonSpinner,
  IonItem
} from '@ionic/react';
import { arrowForwardOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { useHospital } from '../context/HospitalContext'; // 1. Import Global Context Hospital
import './LoginTravelokaStyle.css';
import { APP_CONFIG } from '../config/appConfig';
import { GET_ABSENSI_BYNIK } from '../constants/api';
import { checkIndentity } from '../services/absensi';

const LoginPage: React.FC = () => {
  const history = useHistory();
  const { config } = useHospital(); // 2. Ambil data konfigurasi dinamis hasil hit API

  // 3. Deklarasi State dengan tipe TypeScript yang eksplisit
  const [nip, setNip] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // 4. Fallback jika data API lambat dimuat atau gagal terhubung
  const namaRS = config?.nama || "RSUD Dr. H. Abdul Moeloek";
  const logoRS = config?.logo_rs_url;

  // Fungsi Validasi Form & Submit Data ke SIMRS Core
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Validasi Sederhana: Memastikan NIP/NIK tidak kosong
    if (!nip.trim()) {
      setErrorMsg('NIP atau NIK tidak boleh kosong.');
      return;
    }

    setLoading(true);

    const identity = await checkIndentity(nip.trim());

    if (identity.error) {
      setErrorMsg(identity.error);
      setLoading(false);
      return;
    }

    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    setLoading(false);

    localStorage.setItem('user_nip', identity.data ? identity.data.nip : '');
    localStorage.setItem('user_nik', identity.data ? identity.data.nik : '');
    localStorage.setItem('user_name', identity.data ? identity.data.nama_lengkap : '');
    localStorage.setItem('user_photo_url', identity.data ? identity.data.foto_url : '');
    
    window.location.href = '/absensi';
  }

  return (
    <IonPage>
      <IonContent class="traveloka-bg">
        <div className="login-container">

          {/* HEADER & BRANDING RSUDAM (Dinamis dari API) */}
          <div className="brand-header ion-text-center" style={{ padding: '32px 0 16px 0' }}>
            <img
              src={logoRS}
              alt={namaRS}
              className="rsudam-logo-premium"
              style={{ height: '90px', objectFit: 'contain' }} // Diperbesar sedikit agar teks kecil di logo terbaca
              fetchPriority="high"
            />
            {/* Teks judul h1 dan p dihapus dari sini */}
          </div>

          {/* FORM CARD UTAMA (Clean Card ala Traveloka) */}
          <IonCard className="clean-login-card">
            <IonCardContent>
              <IonText color="dark">
                <h2 className="card-form-title">Selamat Datang</h2>
              </IonText>
              <p className="card-form-subtitle">
                Silakan masukkan identitas pegawai Anda untuk memulai sinkronisasi perangkat harian.
              </p>

              {/* Form Handler HTML5 */}
              <form onSubmit={handleLogin}>
                <div className="input-group">
                  <label className="custom-label">NIP atau NIK Pegawai</label>
                  <IonItem lines="none" className="custom-input-item">
                    <IonInput
                      type="text"
                      inputmode="numeric"
                      value={nip}
                      placeholder="Contoh: 19850321XXXXXXXXXX"
                      clearInput={true}
                      onIonInput={(e) => setNip(e.detail.value || '')}
                      disabled={loading}
                    />
                  </IonItem>

                  {/* Pesan Error Validasi */}
                  {errorMsg && (
                    <p className="error-text-message">{errorMsg}</p>
                  )}
                </div>

                {/* Tombol Aksi Utama */}
                <IonButton
                  type="submit"
                  expand="block"
                  className="traveloka-btn-primary ion-margin-top"
                  disabled={loading}
                >
                  {loading ? (
                    <IonSpinner name="crescent" color="light" />
                  ) : (
                    <>
                      Lanjutkan
                      <IonIcon slot="end" icon={arrowForwardOutline} />
                    </>
                  )}
                </IonButton>
              </form>
            </IonCardContent>
          </IonCard>

          {/* FOOTER INFORMASI KEAMANAN */}
          <div className="secure-footer ion-text-center">
            <IonIcon icon={shieldCheckmarkOutline} className="secure-icon" />
            <IonText color="medium">
              <span> Terhubung aman dengan SIMRS Core Production</span>
            </IonText>
          </div>

        </div>
      </IonContent>
    </IonPage>
  );
};

export default LoginPage;