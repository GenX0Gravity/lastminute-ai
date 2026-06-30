import { create } from 'zustand';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, GoogleAuthProvider, isFirebaseConfigured } from '../../infrastructure/firebase/firebase-client';

export interface OnboardingData {
  name: string;
  profession: 'student' | 'employee' | 'freelancer';
  professionTitle: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  wakeTime: string;
  sleepTime: string;
  productivityStyle: 'pomodoro' | 'deep_work' | 'time_blocking' | 'other';
  goals: string;
  deadlineBufferDays: number;
  notifications: {
    email: boolean;
    browser: boolean;
  };
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  isOnboarded: boolean;
  onboarding?: OnboardingData;
}

interface AuthState {
  user: AppUser | null;
  loading: boolean;
  error: string | null;
  initialize: () => () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  submitOnboarding: (data: OnboardingData) => Promise<void>;
  updateProfile: (data: Partial<OnboardingData>) => Promise<void>;
  loginAsDemo: () => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,
  error: null,

  initialize: () => {
    if (isFirebaseConfigured && auth && db) {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          try {
            const userDocRef = doc(db!, 'users', firebaseUser.uid);
            const userDocSnapshot = await getDoc(userDocRef);

            if (userDocSnapshot.exists()) {
              const profileData = userDocSnapshot.data();
              set({
                user: {
                  uid: firebaseUser.uid,
                  email: firebaseUser.email,
                  displayName: profileData.onboarding?.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
                  isOnboarded: profileData.isOnboarded || false,
                  onboarding: profileData.onboarding,
                },
                loading: false,
              });
            } else {
              // Create default document if user logged in but doc doesn't exist
              const defaultProfile = {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                isOnboarded: false,
                createdAt: new Date().toISOString(),
              };
              await setDoc(userDocRef, defaultProfile);
              set({
                user: {
                  uid: firebaseUser.uid,
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
                  isOnboarded: false,
                },
                loading: false,
              });
            }
          } catch (error) {
            console.error('Error loading Firestore profile:', error);
            set({
              user: {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName || 'User',
                isOnboarded: false,
              },
              loading: false,
            });
          }
        } else {
          set({ user: null, loading: false });
        }
      });
      return unsubscribe;
    } else {
      // Offline/Mock Mode Initialization
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('lastminute_demo_user') : null;
      if (savedUser) {
        set({ user: JSON.parse(savedUser), loading: false });
      } else {
        set({ user: null, loading: false });
      }
      return () => {};
    }
  },

  loginWithEmail: async (email, password) => {
    set({ loading: true, error: null });
    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (err: any) {
        set({ error: err.message || 'Login failed', loading: false });
        throw err;
      }
    } else {
      set({ error: 'Firebase is not configured.', loading: false });
      throw new Error('Firebase is not configured');
    }
  },

  signUpWithEmail: async (email, password) => {
    set({ loading: true, error: null });
    if (isFirebaseConfigured && auth && db) {
      try {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        const userDocRef = doc(db!, 'users', credential.user.uid);
        await setDoc(userDocRef, {
          uid: credential.user.uid,
          email: credential.user.email,
          isOnboarded: false,
          createdAt: new Date().toISOString(),
        });
      } catch (err: any) {
        set({ error: err.message || 'Registration failed', loading: false });
        throw err;
      }
    } else {
      // Mock Sign Up Flow
      const mockUser: AppUser = {
        uid: `user-${Math.random().toString(36).substr(2, 9)}`,
        email,
        displayName: email.split('@')[0],
        isOnboarded: false,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem('lastminute_demo_user', JSON.stringify(mockUser));
      }
      set({ user: mockUser, loading: false });
    }
  },

  loginWithGoogle: async () => {
    set({ loading: true, error: null });
    if (isFirebaseConfigured && auth) {
      try {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } catch (err: any) {
        set({ error: err.message || 'Google login failed', loading: false });
        throw err;
      }
    } else {
      // Mock Google Login
      const mockUser: AppUser = {
        uid: 'demo-google-user',
        email: 'google.guest@lastminute.ai',
        displayName: 'Google Explorer',
        isOnboarded: false,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem('lastminute_demo_user', JSON.stringify(mockUser));
      }
      set({ user: mockUser, loading: false });
    }
  },

  resetPassword: async (email) => {
    if (isFirebaseConfigured && auth) {
      try {
        await sendPasswordResetEmail(auth, email);
      } catch (err: any) {
        set({ error: err.message || 'Password reset request failed' });
        throw err;
      }
    } else {
      console.log(`[Mock Reset Password] Email sent to: ${email}`);
    }
  },

  submitOnboarding: async (onboardingData) => {
    const currentUser = get().user;
    if (!currentUser) throw new Error('No authenticated user');

    set({ loading: true });

    if (isFirebaseConfigured && db) {
      try {
        const docRef = doc(db!, 'users', currentUser.uid);
        await updateDoc(docRef, {
          isOnboarded: true,
          onboarding: onboardingData,
        });

        set({
          user: {
            ...currentUser,
            isOnboarded: true,
            displayName: onboardingData.name,
            onboarding: onboardingData,
          },
          loading: false,
        });
      } catch (error: any) {
        set({ error: error.message || 'Onboarding submission failed', loading: false });
        throw error;
      }
    } else {
      // Mock onboarding submission
      const updatedUser: AppUser = {
        ...currentUser,
        isOnboarded: true,
        displayName: onboardingData.name,
        onboarding: onboardingData,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem('lastminute_demo_user', JSON.stringify(updatedUser));
      }
      set({ user: updatedUser, loading: false });
    }
  },

  updateProfile: async (updates) => {
    const currentUser = get().user;
    if (!currentUser || !currentUser.onboarding) throw new Error('Profile does not exist');

    const updatedOnboarding = {
      ...currentUser.onboarding,
      ...updates,
    };

    if (isFirebaseConfigured && db) {
      const docRef = doc(db!, 'users', currentUser.uid);
      await updateDoc(docRef, {
        onboarding: updatedOnboarding,
      });
    }

    const updatedUser: AppUser = {
      ...currentUser,
      displayName: updatedOnboarding.name,
      onboarding: updatedOnboarding,
    };

    if (!isFirebaseConfigured && typeof window !== 'undefined') {
      localStorage.setItem('lastminute_demo_user', JSON.stringify(updatedUser));
    }

    set({ user: updatedUser });
  },

  loginAsDemo: () => {
    set({ loading: true });
    // Check if there is already a demo user (which might be onboarded)
    const saved = typeof window !== 'undefined' ? localStorage.getItem('lastminute_demo_user') : null;
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure we keep this user
      set({ user: parsed, loading: false, error: null });
      return;
    }

    // Otherwise, create a fresh new demo user who is not onboarded
    const demoUser = {
      uid: 'demo-user-123',
      email: 'demo@lastminute.ai',
      displayName: 'Demo Adventurer',
      isOnboarded: false,
    };
    if (typeof window !== 'undefined') {
      localStorage.setItem('lastminute_demo_user', JSON.stringify(demoUser));
    }
    set({ user: demoUser, loading: false, error: null });
  },

  logout: async () => {
    set({ loading: true });
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch (err: any) {
        console.error('Logout failed:', err);
      }
    } else {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('lastminute_demo_user');
      }
      set({ user: null, loading: false });
    }
  },
}));
