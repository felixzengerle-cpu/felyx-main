import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { supabase } from '../supabase'
import type { Betrieb } from '../types/db'

interface BetriebContextValue {
  betrieb: Betrieb | null
  loading: boolean
  /** Default MwSt rate: from betrieb row or 19 */
  mwstSatzDefault: number
  reload: () => void
}

const BetriebContext = createContext<BetriebContextValue>({
  betrieb: null,
  loading: true,
  mwstSatzDefault: 19,
  reload: () => {},
})

export function BetriebProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const [betrieb, setBetrieb] = useState<Betrieb | null>(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('betriebe')
      .select('*')
      .eq('user_id', userId)
      .limit(1)
      .single()
    setBetrieb(data ?? null)
    setLoading(false)
  }

  useEffect(() => { load() }, [userId])

  return (
    <BetriebContext.Provider value={{
      betrieb,
      loading,
      mwstSatzDefault: betrieb?.mwst_satz_default ?? 19,
      reload: load,
    }}>
      {children}
    </BetriebContext.Provider>
  )
}

export function useBetrieb() {
  return useContext(BetriebContext)
}
