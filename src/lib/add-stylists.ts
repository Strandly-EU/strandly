
import { addStylist } from './directus-mcp';
import { newStylists } from './stylist-data';

async function main() {
  for (const stylist of newStylists) {
    try {
      const newStylist = await addStylist(stylist);
      console.log(`Successfully added stylist: ${newStylist.profile?.first_name}`);
    } catch (error) {
      console.error(`Failed to add stylist: ${stylist.profile?.first_name}`, error);
    }
  }
}

main();
