/* =============================================
   STRUCTURA LIFE
   009 - Supabase Client Configuration
   ============================================= */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';


/* =============================================
   PROJECT CONFIGURATION
   ============================================= */

const SUPABASE_URL =
    'https://fheqsldqriqelpadhpzv.supabase.co';

const SUPABASE_PUBLISHABLE_KEY =
    'sb_publishable_aOwVmVqJr2WO5XCUlb0Xnw_db3V2VK_';


/* =============================================
   SUPABASE CLIENT
   ============================================= */

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storageKey: 'structura-life-auth'
        },

        db: {
            schema: 'public'
        }
    }
);


/* =============================================
   APPLICATION CONFIGURATION
   ============================================= */

export const APP_CONFIG = Object.freeze({
    name: 'Structura Life',
    version: '0.1.0',
    defaultLanguage: 'fr',
    supportedLanguages: Object.freeze(['fr', 'en']),
    defaultTheme: 'system',
    defaultTimezone: 'America/Toronto',
    defaultCurrency: 'CAD'
});
