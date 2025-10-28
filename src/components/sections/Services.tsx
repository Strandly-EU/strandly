// import { Card, CardContent } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import braidingImage from "@/assets/braiding-service.jpg";
// import wigImage from "@/assets/wig-installation.jpg";
// import dyeingImage from "@/assets/hair-dyeing.jpg";

// const services = [
//   {
//     title: "Braiding",
//     description: "From box braids to cornrows, find specialists who create stunning protective styles that last.",
//     image: braidingImage,
//     price: "From €50",
//     popular: true
//   },
//   {
//     title: "Wig Installation",
//     description: "Professional wig fitting and styling for natural-looking results that boost your confidence.",
//     image: wigImage,
//     price: "From €70",
//     popular: false
//   },
//   {
//     title: "Hair Dyeing",
//     description: "Safe color treatments designed specifically for Afro hair, from subtle highlights to bold transformations.",
//     image: dyeingImage,
//     price: "From €80",
//     popular: false
//   }
// ];

// export const Services = () => {
//   return (
//     <section className="py-16 sm:py-20 bg-background">
//       <div className="container mx-auto px-4 sm:px-6 lg:px-8">
//         <div className="text-center mb-12">
//           <h2 className="text-3xl sm:text-4xl md:text-5xl font-prata font-bold text-foreground mb-4">
//             Services
//           </h2>
//           <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
//             Our platform connects you with experienced stylists who understand and celebrate Afro hair. 
//             From traditional braiding techniques to modern styling, find the perfect service for your hair journey.
//           </p>
//         </div>

//         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
//           {services.map((service, index) => (
//             <Card key={index} className="group overflow-hidden border-0 bg-card/50 backdrop-blur-sm hover:shadow-warm transition-all duration-300">
//               <CardContent className="p-0">
//                 <div className="relative">
//                   <img
//                     src={service.image}
//                     alt={service.title}
//                     className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-300"
//                   />
//                   {service.popular && (
//                     <div className="absolute top-4 left-4">
//                       <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium">
//                         Popular
//                       </span>
//                     </div>
//                   )}
//                   <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg">
//                     <span className="font-semibold text-primary text-sm">
//                       {service.price}
//                     </span>
//                   </div>
//                 </div>
                
//                 <div className="p-6">
//                   <h3 className="text-2xl font-prata font-semibold text-foreground mb-3">
//                     {service.title}
//                   </h3>
//                   <p className="text-muted-foreground mb-6 leading-relaxed">
//                     {service.description}
//                   </p>
//                   <Button variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
//                     Book Now
//                   </Button>
//                 </div>
//               </CardContent>
//             </Card>
//           ))}
//         </div>

//         <div className="text-center mt-12">
//           <Button variant="hero" size="lg">
//             Discover More
//           </Button>
//         </div>
//       </div>
//     </section>
//   );
// Temporary placeholder component
export const Services = () => {
  return null;
};