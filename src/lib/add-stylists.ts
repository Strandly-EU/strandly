import { logger } from '@/utils/logger';


// import { addStylist } from './directus-mcp'; // Function not exported
import { newStylists } from './stylist-data';

async function main() {
  for (const stylist of newStylists) {
    try {
      // const newStylist = await addStylist(stylist); // Function not available
      
    } catch (error) {
      logger.error(`Failed to add stylist: ${(stylist.profile as any)?.first_name}`, error);
    }
  }
}

main();
