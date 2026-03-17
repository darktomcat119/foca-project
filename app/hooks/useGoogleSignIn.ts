import { auth } from '@/app/firebaseConfig';
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { useEffect, useState } from 'react';
import logger from '../utils/logger';

export const useGoogleSignIn = () => {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    logger.log('🔧 Configurando GoogleSignin...');
    try {
      GoogleSignin.configure({
        webClientId: "1084732932757-eg4587gu38j0gdcpko0i66qiv6c5sjo6.apps.googleusercontent.com",
        offlineAccess: false,
        forceCodeForRefreshToken: true,
      });
      logger.log('✅ GoogleSignin configurado com sucesso');
    } catch (error) {
      logger.error('❌ Erro ao configurar GoogleSignin:', error);
    }
    setIsInitialized(true);
  }, []);

  const signInWithGoogle = async () => {
    try {
      logger.log('🚀 Iniciando login com Google Sign-In...');
      
      // Check if device supports Google Play Services
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      logger.log('✅ Google Play Services disponível');
      
      // Sign in with Google
      const response = await GoogleSignin.signIn();
      
      if (isSuccessResponse(response)) {
        logger.log('✅ Login Google realizado com sucesso');
        logger.log('📋 User info:', response.data);
        
        // Get the ID token from the response
        const idToken = response.data.idToken;
        
        if (!idToken) {
          logger.error('❌ ID Token é null. Dados do response:', JSON.stringify(response.data, null, 2));
          throw new Error('ID Token não encontrado. Verifique a configuração do webClientId no Firebase Console.');
        }
        
        logger.log('🎫 Token obtido com sucesso');
        
        // Create a Google credential with the token
        const googleCredential = auth.GoogleAuthProvider.credential(idToken);
        
        // Sign-in the user with the credential in Firebase
        const userCredential = await auth().signInWithCredential(googleCredential);
        logger.log('🔥 Login no Firebase realizado com sucesso!');
        logger.log('👤 Informações do usuário Firebase:', {
          uid: userCredential.user.uid,
          displayName: userCredential.user.displayName,
          email: userCredential.user.email,
          photoURL: userCredential.user.photoURL,
          metadata: userCredential.user.metadata
        });
        
        return userCredential.user;
      } else {
        logger.log('ℹ️ Login cancelado pelo usuário');
        throw new Error('Login cancelado pelo usuário');
      }
    } catch (error) {
      logger.error('❌ Erro no login Google:', error);
      
      if (isErrorWithCode(error)) {
        switch (error.code) {
          case statusCodes.SIGN_IN_CANCELLED:
            logger.log('ℹ️ Login cancelado pelo usuário');
            throw new Error('Login cancelado');
          case statusCodes.IN_PROGRESS:
            logger.log('ℹ️ Login já em progresso');
            throw new Error('Login já em andamento');
          case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
            logger.log('❌ Google Play Services não disponível');
            throw new Error('Google Play Services não disponível');
          default:
            logger.log('❌ Erro desconhecido:', error);
            throw error;
        }
      } else {
        logger.log('❌ Erro não relacionado ao Google Sign-In:', error);
        throw error;
      }
    }
  };

  return {
    signInWithGoogle,
    isReady: isInitialized,
  };
};