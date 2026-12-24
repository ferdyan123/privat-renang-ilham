'use server'
import { revalidatePath } from 'next/cache'

// Buang cache landing page supaya perubahan admin langsung kelihatan
export async function segarkanLandingPage() {
  revalidatePath('/')
}
