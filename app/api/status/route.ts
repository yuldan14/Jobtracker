import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase';

export async function GET() {
  const configured = isSupabaseConfigured();
  return NextResponse.json({
    database: configured ? 'Supabase' : 'SQLite (Local)',
    isSupabaseConfigured: configured,
  });
}
