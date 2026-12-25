'use server'
import { revalidateTag } from 'next/cache'

// Buang cache landing page supaya perubahan admin langsung kelihatan
export async function segarkanLandingPage() {
  revalidateTag('landing')
}
