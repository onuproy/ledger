import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { useUiStore } from './uiStore'
import type { ProfileInput } from '../types'

interface ProfileState {
  name: string
  email: string
  avatarColor: string
  avatarEmoji: string | null
  currency: string
  language: string
  isAdmin: boolean
  isLoading: boolean
  /** The user whose saved profile is loaded. Saving writes every field, so it needs this first. */
  loadedUserId: string | null
  fetchProfile: () => Promise<void>
  saveProfile: (partial: Partial<ProfileInput>) => Promise<{ error: string | null }>
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  name: '',
  email: '',
  avatarColor: '#6366f1',
  avatarEmoji: null,
  currency: 'BDT',
  language: 'en',
  isAdmin: false,
  isLoading: false,
  loadedUserId: null,

  fetchProfile: async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session?.user) {
      set({
        name: '',
        email: '',
        avatarColor: '#6366f1',
        avatarEmoji: null,
        currency: 'BDT',
        language: 'en',
        loadedUserId: null,
      })
      return
    }

    set({ isLoading: true })

    const userId = session.user.id
    const email = session.user.email ?? ''

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      set({ email, isLoading: false })
      return
    }

    if (data) {
      if (data.language === 'en' || data.language === 'bn') {
        useUiStore.getState().setLanguage(data.language)
      }
      set({
        name: data.name ?? '',
        email,
        avatarColor: data.avatar_color ?? '#6366f1',
        avatarEmoji: data.avatar_emoji ?? null,
        currency: data.currency ?? 'BDT',
        language: data.language ?? 'en',
        isAdmin: data.is_admin ?? false,
        isLoading: false,
        loadedUserId: userId,
      })
      return
    }

    // No profiles row exists yet (nothing seeds one on signup) — fall back to
    // whatever was captured in auth metadata at registration time.
    const meta = session.user.user_metadata ?? {}
    set({
      name: meta.name ?? '',
      email,
      avatarColor: meta.avatar_color ?? '#6366f1',
      avatarEmoji: null,
      currency: meta.currency ?? 'BDT',
      language: meta.language ?? 'en',
      isLoading: false,
      loadedUserId: userId,
    })
  },

  saveProfile: async (partial) => {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session?.user) return { error: 'Not signed in' }

    if (get().loadedUserId !== session.user.id) await get().fetchProfile()
    if (get().loadedUserId !== session.user.id) {
      return { error: "Couldn't load your profile. Try again." }
    }

    const current = get()
    const next = {
      name: partial.name ?? current.name,
      avatar_color: partial.avatar_color ?? current.avatarColor,
      avatar_emoji: partial.avatar_emoji !== undefined ? partial.avatar_emoji : current.avatarEmoji,
      currency: partial.currency ?? current.currency,
      language: partial.language ?? current.language,
    }

    const { error } = await supabase.from('profiles').upsert({
      id: session.user.id,
      is_admin: current.isAdmin,
      ...next,
    })

    if (error) return { error: error.message }

    set({
      name: next.name,
      avatarColor: next.avatar_color,
      avatarEmoji: next.avatar_emoji,
      currency: next.currency,
      language: next.language,
    })

    return { error: null }
  },
}))
