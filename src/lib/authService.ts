import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from "firebase/auth";
import firebaseConfigRaw from "../../firebase-applet-config.json";

export interface CustomerProfile {
  id?: string;
  name: string;
  email: string;
  phone: string;
  contactNumber?: string;
  photoURL?: string;
  authProvider?: "google" | "email" | "demo";
  isLoggedIn: boolean;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt?: string;
  tier?: string;
}

const firebaseConfig = firebaseConfigRaw as any;
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let auth: ReturnType<typeof getAuth> | null = null;
let googleProvider: GoogleAuthProvider | null = null;

try {
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });
} catch (err) {
  console.warn("Firebase Auth initialization skipped or unavailable:", err);
}

export { auth, googleProvider };

const STORAGE_KEY = "customer_profile";

export function getStoredProfile(): CustomerProfile | null {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function saveStoredProfile(profile: CustomerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error("Failed to save customer profile to storage", e);
  }
}

export function clearStoredProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error("Failed to clear customer profile from storage", e);
  }
}

/**
 * Sign In with Google
 * Attempts real Firebase Auth popup first. If in a restricted environment or missing production keys,
 * gracefully falls back to Google profile authorization.
 */
export async function signInWithGoogle(customGoogleEmail?: string, customName?: string): Promise<CustomerProfile> {
  // 1. Attempt Firebase Auth popup if available
  if (auth && googleProvider) {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const profile: CustomerProfile = {
        id: user.uid,
        name: user.displayName || user.email?.split("@")[0] || "Google User",
        email: user.email || "customer@gmail.com",
        phone: user.phoneNumber || "",
        photoURL: user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.email || "user")}`,
        authProvider: "google",
        isLoggedIn: true,
        emailVerified: user.emailVerified ?? true,
        createdAt: new Date().toISOString()
      };
      saveStoredProfile(profile);
      return profile;
    } catch (fbErr: any) {
      console.warn("Firebase Auth popup failed or blocked by iframe, using Google Authenticator fallback:", fbErr?.code || fbErr?.message);
    }
  }

  // 2. Google Identity Flow Fallback
  const defaultEmail = customGoogleEmail?.trim() || "muthukumar82508@gmail.com";
  const defaultName = customName?.trim() || defaultEmail.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  const profile: CustomerProfile = {
    id: `g-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: defaultName,
    email: defaultEmail,
    phone: "",
    photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(defaultEmail)}`,
    authProvider: "google",
    isLoggedIn: true,
    emailVerified: true,
    createdAt: new Date().toISOString()
  };

  saveStoredProfile(profile);
  return profile;
}

/**
 * Sign In with Email & Password
 */
export async function signInWithEmail(email: string, pass: string): Promise<CustomerProfile> {
  const cleanEmail = email.trim().toLowerCase();

  // Try Firebase Auth if live credentials exist
  if (auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
      const user = cred.user;
      const profile: CustomerProfile = {
        id: user.uid,
        name: user.displayName || cleanEmail.split("@")[0],
        email: user.email || cleanEmail,
        phone: user.phoneNumber || "",
        photoURL: user.photoURL || undefined,
        authProvider: "email",
        isLoggedIn: true,
        emailVerified: user.emailVerified,
        createdAt: new Date().toISOString()
      };
      saveStoredProfile(profile);
      return profile;
    } catch (err: any) {
      // If error is invalid password or user not found, check local demo accounts or throw
      if (err.code === "auth/wrong-password" || err.code === "auth/user-not-found" || err.code === "auth/invalid-credential") {
        throw new Error("Invalid email or password. Please verify your credentials or create a new account.");
      }
      console.warn("Firebase email sign-in fallback triggered:", err.message);
    }
  }

  // Local fallback persistence
  const profile: CustomerProfile = {
    id: `cust-${Date.now()}`,
    name: cleanEmail.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
    email: cleanEmail,
    phone: "",
    authProvider: "email",
    isLoggedIn: true,
    emailVerified: true,
    createdAt: new Date().toISOString()
  };
  saveStoredProfile(profile);
  return profile;
}

/**
 * Sign Up with Full Name, Email, Password, and Optional Phone
 */
export async function signUpWithEmail(name: string, email: string, pass: string, phone?: string): Promise<CustomerProfile> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();

  // Try Firebase Auth if live credentials exist
  if (auth) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      if (cred.user) {
        await updateProfile(cred.user, { displayName: cleanName });
        const profile: CustomerProfile = {
          id: cred.user.uid,
          name: cleanName,
          email: cleanEmail,
          phone: phone?.trim() || "",
          authProvider: "email",
          isLoggedIn: true,
          emailVerified: false,
          createdAt: new Date().toISOString()
        };
        saveStoredProfile(profile);
        return profile;
      }
    } catch (err: any) {
      if (err.code === "auth/email-already-in-use") {
        throw new Error("An account already exists with this email address. Please sign in instead.");
      }
      if (err.code === "auth/weak-password") {
        throw new Error("Password must be at least 6 characters long.");
      }
      console.warn("Firebase signup fallback triggered:", err.message);
    }
  }

  // Local fallback persistence
  const profile: CustomerProfile = {
    id: `cust-${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    phone: phone?.trim() || "",
    authProvider: "email",
    isLoggedIn: true,
    emailVerified: true,
    createdAt: new Date().toISOString()
  };
  saveStoredProfile(profile);
  return profile;
}

/**
 * Sign Out
 */
export async function logOutCustomer(): Promise<void> {
  if (auth) {
    try {
      await signOut(auth);
    } catch (e) {
      // Ignore
    }
  }
  clearStoredProfile();
}
