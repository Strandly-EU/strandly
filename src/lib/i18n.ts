import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      "footer.brand": "Strandly",
      "footer.brand_description": "Discover and book Afro hairstylists in your city.",
      "footer.company_title": "Company",
      "footer.about_us": "About Us",
      "footer.learn_more": "Learn More",
      "footer.legal_title": "Legal",
      "footer.privacy_policy": "Privacy Policy",
      "footer.terms_of_service": "Terms of Service",
      "footer.cookie_policy": "Cookie Policy",
      "footer.impressum": "Impressum",
      "footer.copyright": "© 2024 Strandly. All rights reserved.",
      "footer.instagram": "Instagram",
      "impressum.title": "Impressum",
      "impressum.company_name": "STRANDLY",
      "impressum.represented_by_name": "Sheila Chelangat",
      "impressum.address": "Gehestraße 13\n01127 Dresden\nGermany",
      "impressum.represented_by_label": "Represented by:",
      "impressum.contact_label": "Contact:",
      "impressum.email_label": "Email:",
      "impressum.email": "hello@strandlyeu.com",
      "impressum.business_information_label": "Business Information:",
      "impressum.business_type_label": "Business Type:",
      "impressum.business_type": "Einzelunternehmen",
      "impressum.registered_at_label": "Registered at:",
      "impressum.registered_at": "Dresden, Germany",
      "impressum.responsible_for_content_label": "Responsible for Content (§ 55 Abs. 2 RStV):",
      "impressum.responsible_for_content_name": "Sheila Chelangat"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    }
  });

export default i18n;
