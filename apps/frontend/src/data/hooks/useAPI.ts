import axios from 'axios'
import { useCallback, useMemo } from 'react'
import useUser from './useUser'

const URL_BASE = process.env.NEXT_PUBLIC_API_URL

export default function useAPI() {
  const { token } = useUser()

  const config = useMemo(
    () => ({
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }),
    [token]
  )

  const adjustURI = (uri: string) => (uri.startsWith('/') ? uri.slice(1) : uri)

  const httpGet = useCallback(
    async function <T>(uri: string): Promise<T | undefined> {
      try {
        const { data } = await axios.get(`${URL_BASE}/${adjustURI(uri)}`, config)
        return data
      } catch (error) {
        console.error(error)
      }
    },
    [config]
  )

  const httpPost = useCallback(
    async function <T>(uri: string, body: any): Promise<T | undefined> {
      const { data } = await axios.post(`${URL_BASE}/${adjustURI(uri)}`, body, config)
      return data
    },
    [config]
  )

  /* For any late implementation */
  const httpDelete = useCallback(
    async function <T>(uri: string): Promise<T | undefined> {
      const { data } = await axios.delete(`${URL_BASE}/${adjustURI(uri)}`, config)
      return data
    },
    [config]
  )

  return { httpGet, httpPost, httpDelete }
}
