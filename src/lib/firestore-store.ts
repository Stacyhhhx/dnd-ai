'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/lib/firebase';
import type { Campaign, UserSettings } from '@/types/dnd';

export const DEFAULT_USER_SETTINGS: Omit<UserSettings, 'ownerId' | 'updatedAt'> = {
  mode: 'demo',
  preset: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  apiKey: '',
};

export function subscribeUserCampaigns(
  uid: string,
  onData: (campaigns: Campaign[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'campaigns'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Campaign[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<Campaign, 'id'>),
        id: d.id,
      }));
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'campaigns');
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function createCampaignDoc(
  campaign: Omit<Campaign, 'id' | 'ownerId'>
): Promise<Campaign> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再保存冒险存档。');
  }

  const ref = doc(collection(db, 'campaigns'));
  const payload: Omit<Campaign, 'id'> = {
    ...campaign,
    ownerId: user.uid,
  };

  try {
    await setDoc(ref, payload);
    return { ...payload, id: ref.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `campaigns/${ref.id}`);
  }
}

export async function updateCampaignDoc(
  campaignId: string,
  patch: Partial<Omit<Campaign, 'id' | 'ownerId' | 'createdAt'>>
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再同步冒险进度。');
  }

  const ref = doc(db, 'campaigns', campaignId);
  try {
    await updateDoc(ref, {
      ...patch,
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `campaigns/${campaignId}`);
  }
}

export async function deleteCampaignDoc(campaignId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再删除存档。');
  }

  const ref = doc(db, 'campaigns', campaignId);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `campaigns/${campaignId}`);
  }
}

export async function loadUserSettings(uid: string): Promise<UserSettings> {
  const ref = doc(db, 'userSettings', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return {
        ...DEFAULT_USER_SETTINGS,
        ownerId: uid,
        updatedAt: Date.now(),
      };
    }
    return snap.data() as UserSettings;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userSettings/${uid}`);
  }
}

export async function saveUserSettings(
  settings: Omit<UserSettings, 'ownerId' | 'updatedAt'>
): Promise<UserSettings> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('请先登录后再保存 AI DM 设置。');
  }

  const ref = doc(db, 'userSettings', user.uid);
  const payload: UserSettings = {
    ownerId: user.uid,
    mode: settings.mode,
    preset: settings.preset,
    baseUrl: settings.baseUrl.trim().slice(0, 300),
    model: settings.model.trim().slice(0, 120),
    apiKey: (settings.apiKey ?? '').trim().slice(0, 512),
    updatedAt: Date.now(),
  };

  try {
    await setDoc(ref, payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userSettings/${user.uid}`);
  }
}
