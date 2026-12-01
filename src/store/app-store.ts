import { Post, Room } from '@/payload-types'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { axios } from '@/lib/axios'

interface AppState {
  posts: (Post & { liked?: boolean; likes?: number })[]
  rooms: Room[]

  loadingPosts: boolean
  loadingRooms: boolean
  totalRooms: number // <--- add this

  loadRooms: (query?: {
    s?: string
    limit?: number
    page?: number
    city?: string
    minPrice?: number
    maxPrice?: number
  }) => Promise<void>
  clearRooms: () => void
  getRoom: (id: string) => Room | null
  getPost: (id: string) => Post | null
  loadPosts: () => Promise<void>
  likePost: (id: string) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      posts: [],
      rooms: [],
      loadingPosts: false,
      loadingRooms: false,
      totalRooms: 0,

      getRoom(id) {
        const rooms1 = this.rooms.filter((room) => room.id == id)
        return rooms1.length ? rooms1[0] : null
      },

      getPost(id) {
        const rooms1 = this.posts.filter((post) => post.id == id)
        return rooms1.length ? rooms1[0] : null
      },

      clearRooms: () => set({ rooms: [], totalRooms: 0 }),

      loadRooms: async (query) => {
        try {
          const q = query?.s || ''
          const limit = query?.limit || 10
          const page = query?.page || 1
          const city = query?.city || ''
          const minPrice = query?.minPrice || 0
          const maxPrice = query?.maxPrice || 9999999

          set({ loadingRooms: true })
          const res = await axios.get(
            `/api/rooms?page=${page}&limit=${limit}` +
              `&where[title][like]=${q}` +
              `&where[city][like]=${city}` +
              `&where[pricePerMonth][greater_than_equal]=${minPrice}` +
              `&where[pricePerMonth][less_than_equal]=${maxPrice}`,
          )
          const data: Room[] = res.data?.docs || []
          set({
            rooms: data,
            totalRooms: res.data?.totalDocs || res.data?.total || 0, // adapt to your API's total count property
          })
        } catch (error) {
          console.log('failed to load rooms', error)
          set({ rooms: [], totalRooms: 0 })
        } finally {
          set({ loadingRooms: false })
        }
      },

      // Load Posts from API
      loadPosts: async () => {
        try {
          set({ loadingPosts: true })
          const res = await axios.get('/api/posts')
          // You might want to persist `liked` and `likes` if server supports it.
          const data: (Post & { liked?: boolean; likes?: number })[] = res.data.docs
          set({ posts: data })
        } catch (error) {
          console.error('Failed to load posts:', error)
        } finally {
          set({ loadingPosts: false })
        }
      },

      // Like a post locally (for demo, UI feedback, not server-persisted)
      likePost: (id) => {
        set((state) => ({
          posts: state.posts.map((post) =>
            post.id === id
              ? {
                  ...post,
                  likes: typeof post.likes === 'number' ? post.likes + 1 : 1,
                  liked: true, // Local UI flag
                }
              : post,
          ),
        }))
        // For real server-side likes, you can:
        // await axios.post(`/api/posts/${id}/like`);
      },
    }),
    {
      name: 'rooms-app-storage',
      // Never persist room listings in localStorage; rooms require an active authenticated session
      partialize: (state) => ({ posts: state.posts }),
    },
  ),
)
