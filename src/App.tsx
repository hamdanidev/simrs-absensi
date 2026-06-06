import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import AbsensiPage from './pages/AbsensiPage';
import LoginPage from './pages/LoginPage';
import { HospitalProvider } from './context/HospitalContext';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/**
 * Ionic Dark Mode
 */
import '@ionic/react/css/palettes/dark.system.css';

/* Theme variables */
import './theme/variables.css';
import './theme/global.css';

setupIonicReact({
  mode: 'md'
});

const App: React.FC = () => {
  const checkAuth = () => !!localStorage.getItem('user_nip');

  return (
    <IonApp>
      <HospitalProvider>
        <IonReactRouter>
          <IonRouterOutlet>

            {/* Halaman Utama Absensi */}
            <Route
              exact
              path="/absensi"
              render={() => checkAuth() ? <AbsensiPage /> : <Redirect to="/login" />}
            />

            {/* Halaman Login / Input NIP Awal */}
            <Route
              exact
              path="/login"
              render={() => !checkAuth() ? <LoginPage /> : <Redirect to="/absensi" />}
            />

            {/* Jalur Pengalihan Root Aplikasi */}
            <Route exact path="/">
              <Redirect to={checkAuth() ? "/absensi" : "/login"} />
            </Route>

          </IonRouterOutlet>
        </IonReactRouter>
      </HospitalProvider>
    </IonApp>
  );
};

export default App;