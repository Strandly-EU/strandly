import { createDirectus, rest, readItems, createItem, updateItem, deleteItem, uploadFiles } from '@directus/sdk';

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || "/api";

const directus = createDirectus(DIRECTUS_URL).with(rest());

export default directus;
export { readItems, createItem, updateItem, deleteItem, uploadFiles };