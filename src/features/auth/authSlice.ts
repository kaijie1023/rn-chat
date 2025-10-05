import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth } from "../../api/firebase";

export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }: any) => {
    const userCred = await signInWithEmailAndPassword(auth, email, password);
    return { uid: userCred.user.uid, email: userCred.user.email };
  }
);

export const register = createAsyncThunk(
  "auth/register",
  async ({ email, password }: any) => {
    const userCred = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    return { uid: userCred.user.uid, email: userCred.user.email };
  }
);

export const logout = createAsyncThunk("auth/logout", async () => {
  await signOut(auth);
});

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, loading: false },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
      })
      .addCase(login.pending, (state) => {
        state.loading = true;
      })
      .addCase(login.rejected, (state) => {
        state.loading = false;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
      });
  },
});

export default authSlice.reducer;
