import { createContext, use } from 'react'
import type { Item } from '../content'

/** where on the screen a project was tapped, so that it can grow from there */
export type From = { x: number; y: number; w: number; h: number; yaw: number }
export const OpenProject = createContext<(item: Item, from?: From) => void>(() => {})
export const useOpenProject = () => use(OpenProject)
