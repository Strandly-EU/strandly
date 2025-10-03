import { createDirectus, rest, authentication, readItems, createItem, updateItem } from '@directus/sdk'

const directusUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com'
const directusToken = import.meta.env.VITE_DIRECTUS_TOKEN || 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u'

const directus = createDirectus(directusUrl)
  .with(rest())
  .with(authentication())

export const directusAdmin = createDirectus(directusUrl)
  .with(rest())
  .with(authentication())

// Set the token for authentication
if (directusToken) {
  directus.setToken(directusToken)
  directusAdmin.setToken(directusToken)
}

export { readItems, createItem, updateItem }
export default directus