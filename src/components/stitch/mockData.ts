import { ReactNode } from 'react';

export const mockUsers = {
  currentUser: {
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuAsbc9xnBlXGRYnULzp6ZRzDvC3o3uBrj4fgLQQSjGIg_sa7RZ5IvejSl-9jn3UA1VgNrxGI2yaQL64Hyvl2lu1zhtHD6U6Y7GwKlc2RueULuMjaskj156H_ZpCgFO6PCd110HxTaPQVcDxzcr2fBpxPEmomMdW-pVHHc-UnBQJNGSoiEtknE92UVLwATAWTHUBy-Jrw6QsezRtBc0ZxCkid2xtVpLuqmmD83QRvi0jzbDMKRFDv8WtRhKo4QAuLbgVlTQV-MbyU1c",
    name: "User"
  }
};

export const masterStylists = [
  {
    id: 's1',
    name: "Julian",
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCKbAhARB_Ua5URturmf0sFOCbztRxbmwFxCq7GOZPD4BYIMnfpv0jQgh3XyP7mN_bvM4lZH1j6yymcAW1bs8DNDoMeXFaw7MoJng-I2CXD9gRI0iHZ3nhG9egmOIbsqOt_eLi17rDzsj8D6mBCa7Va39a9pCvqZYkeVW3YjEXNd0J-RLjmhvtb63fllDHF7PV50FquZ8eIapOUAPvBzVMtQ_ICaKDqqHViC0xvRxI4gKdAvub-sh_FWyyfgPY-UWeSjrCyJnBrBO8",
    isActive: true
  },
  {
    id: 's2',
    name: "Elena",
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCc187BiOQvr4IX6mf-uEeLiXRIpyoravs04DBqWQQMShvU2Ra0buFr-_PDz3BSlD5KPzg3kn3OorXIDVDuRfKkRsbVRnIVhASZJ-IxOM_4RkySGv8zeEUvJgwUfymqHbAXOVxOW0qSs9vBttE7OCuB8VsiiNhCuCdND3sSyhOdHX4_c3j1udH4Meh-tEYaczwUYLbqp-4ii1jOe3WQKCbgJH4P4ZKGcBCl3t4jQ1LQcWW7dkLsTIDG0hTgTksem_uflbrcMI5JYhw",
    isActive: false
  },
  {
    id: 's3',
    name: "Marcus",
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBWVReP2TAy0-LKAKH7Zp3CwTjWqc4lanJUFEDDTx9JP6WeR4fUZ-_j9xF-QSqjDWUHT-FB6iktfnnBiGD9Zhj1Ecdr9ROJ19PXrpiGgZJ8aYx8Y1wnqPWV4ubSZQki5jIYM4vBasOGD0mafT9WsgiDfdCAw0SqyYJDLWl5YyBYsuZuVDwSYTFzFUTf-8FHdQc01IyucyK1pI7KxAJx_M9dxuUDyx-Y1n9HmyKKKMmZpa58FRBIuNm-N9f_FH62FeMGb73U3jVm_TE",
    isActive: false
  },
  {
    id: 's4',
    name: "Sasha",
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBOmxP3CqsWrJKfLpUySqE5btdH7nO4sZuIS7D_7MrK2MIyYBit_R1BObrpNmkZo8dYL40RRwAsRMeBpnhhiMoFCI1spz7rZKz8oAUzUcigRK5jlCUsg5qF3MuAs9DTdtQWwmAFLCECjZ1d7-AOW4ftA0xZATTw6O8uyBz4KWdbQxjERNb66DW77LqUYgIkwq2fvJ2ZLgQit8qEKk_sIwhxHwWLb_7Voul8wCypU4BMg-C4upZamYOiEX7J_6fIOntQoLbjmPokAV8",
    isActive: false
  },
  {
    id: 's5',
    name: "Victor",
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBHb12YNgQGtvYsff6lCz5hr37-Cy9McXWoULtX-Ph7qdB1D5XZabyyenKqbArRrK9kWsXlrU0lm50kNuq0iEQS2VSWs5KG2Y2P1XBcuEPhiTuRmcs8IGba1l8QLTi9dKop-nju3TbABnDm6n_cfLv1gVFxwvC8ZCp6yRgLMKHyeW7zcgtDIKAR9dT_vAohHVHpFd-8kgBnagu54Jvce8DogFCPugfE6I4emE6ImSgEoOTH4g4pgITJ60I4tQp2tPNhNkqGIXAcow0",
    isActive: false
  }
];

export const nearbyStylists = [
  {
    id: 'n1',
    name: "Aurelius Vane",
    salon: "The Gilded Shear Boutique",
    rating: 4.9,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuAV4t0GaS0zn3q4ATJCHkZT5hK3Mbp7aLGy3kS3DNqgW8jCbliQtWk1TR9S7BM8KtgClULbFNlzTbCN4OU86Ydpg-wuDY9yf8orMuStpDF62iRghsEqDTU6JwpqIQVApkNeMYwsqBpoUylrOLRwLnjZ4Yf0Applkwp8NsmoCEDL_cE7McMCXciRi07XiF26L3q42bJY-eOOmCNBn3zbnhlgdZ1xT0t9Qf0Ox1Q_PknOU65lAY7Jg_tfuWlZyn9vKpi-qAKczrIwQ00"
  },
  {
    id: 'n2',
    name: "Isolde Thorne",
    salon: "Specializing in avant-garde textures and organic color melting.",
    rating: 0,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuAk55f28UzA1HI7kkLiFOE7nZ3XqCMv7OpmrZVmYZ8tBqZucZm7gUlbnSwDgfBtpk0MimKtcvO95-9pFdJpH1IvdrPQAhhWEscLJXr1MemBgXUB2K4yJqFmxeGnY3su8nGanEjC9_f9SrNri7N_JZkYneooy6EDPUF_mw0bBkL9n-0rw6kziz2wpJ6M372pMlbNY3KpmPXUyx4rl86WLju_rppEWiSQFaTNxrDiZ0zbUKdi8DtPWVW_9OE1hxEAOC5WJExHMv_ybHo"
  },
  {
    id: 'n3',
    name: "Caspian Reed",
    salon: "Architectural Hair Design",
    rating: 0,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBKqDZo9figlIOKjbSShJcotof2sjco3YPpHwsbCc1JV_sB34JjPu13-X4U7FTvwNW7F_2nsgDV5UXydoEX8X0L7ZUzj80fh2KlrN-XSp4UjyHurbdCKnl0aRT1Kp_XqjQ8dJP-V60xeuz2pHG-awsOsCC01rBGkYsN3r1yqjh9xGovnQjvXmy9p7exAfM91OZZNH8VFDyMBOWr3hjH8XUJIUdqNW29Cox-yDx0a2qyKCtOPXSfVb0vLKFnD0RZaAuUfZMoebW24XE"
  }
];

export const scanMatches = [
  {
    id: 'm1',
    name: "Julian Vance",
    specialty: "Sculpted Layers",
    rating: 4.9,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCDiWz01fgglK3qkGLiS9kd6z4eDhGtM-tAjdRHSohWruIj39dkAmJwzi4ME03cELV1ThW2vaejaWYuq7R_uInhQwQhSV4xTIywpYlfyl8ntVvQmkTQgqw9xafBsJwByg_yCQCaFBhBLxcIvDvvJXtp2XzVC4Siv-Nu17wwwg8Q0E_YTEebM3Os8v13r9HYeqkjNai07b07Rd39cVprxkbOtGZMeOWofOskbu1lo1f5TuB-3aPTbmN48PC-h8rkJb7guUHDHSQiWqs"
  },
  {
    id: 'm2',
    name: "Elena Moretti",
    specialty: "Golden Balayage",
    rating: 5.0,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuDq0fS3LzXKzwDx7a2jdx2T90_KkvdMZd7UZ7qexWvxFQVm0wzIPMOUGl4DsRzpTW7bgaGR7LCSSxt86tGTX2h-30ypvBVry0t13xW7HYYkGLrPYdMF5u-Uj-0xLj4wDSoPc5TFeqiFL-21A2PfQx1FxTCsRAqwvDcXqUvTKNUl0LwMmEZAlq2IN_hRV916jx788sGT-NLMT21DtYUNL2ToNaF8BlIUmYvcf2tzYIwMDDznf9a5DdeO6OQ9SC_vfowEa9TKhPDrgGQ"
  },
  {
    id: 'm3',
    name: "Marcus Thorne",
    specialty: "Avant-Garde Cuts",
    rating: 4.8,
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuDNm-jDLKb5Y7Ub4_XhEd0S0SfX_Xka2l8ML06NH-UX9rl_FipErtOaG3zZXzRPLGrvET-aPPQW4K1xiTMPnSJrPaXVqI9obwitI0HQREP0c5Aake4p_APFSQVOnRc9nQWqPCpXNMLflY-KiS28cw94_X1c2cd0WNsBTRoQl4uEAPNWnz7_CzQCv1B7FzxzpSdhzQSTsQeZvfC2DJlIaycFaPX9NmLdg88jJQ_I8pdzDacHJcEe8345i_MGoJ856_f8bQ7Kv9w6qVQ"
  }
];

export const stylistIsabella = {
  name: "Isabella Lewis",
  title: "Master Colorist & Texture Specialist",
  rating: 4.9,
  reviewsCount: 124,
  imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCuDCbLUneRjThHp7nygaWE4l1Bm829iW9zRaQOwadim-4rwt8ZDqK08-_oLIpq5CO53ypzdu8nwY2LLr15P_jfHDHmii9eTIE_hfhSsJFRl3tOr1Ul4OclTVt78qtxMhx56V1BN10IiSwUpG9PSyH80h88Bwigt_ZYL6pB9hfn3N7a7kg36gzbwK271mLJCma40EFQ9BlgfufIlNbb9IMj_wZsmm0t15sqth47SgWSZBTogFtb8NKKL5zdx_o_xVnotKrAU96pjdQ",
  tags: ["Balayage", "Silk Press", "Keratin Treatment"],
  bio: "With over a decade of experience in high-fashion editorial work, Isabella specializes in the intersection of health and artistry. Her expertise in textured hair science ensures every treatment is a bespoke sensory journey."
};
