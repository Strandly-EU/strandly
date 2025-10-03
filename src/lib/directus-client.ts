import { createDirectus, rest, readItems, createItem, updateItem, deleteItem, uploadFiles } from '@directus/sdk';

const directus = createDirectus(import.meta.env.VITE_DIRECTUS_URL).with(rest());

export default directus;
export { readItems, createItem, updateItem, deleteItem, uploadFiles };