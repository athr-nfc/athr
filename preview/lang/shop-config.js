/* ============================================================
   Zekra shop settings
   Everything the studio and the checkout need to quote a price
   lives here, in one file. Edit the values, not the code.

   PRICES ARE NOT SET. While a price is null the page keeps the price
   position and shows a dash (—) in it, and the order carries the design
   and the form only. Put the numbers here and they appear everywhere,
   nothing else in the code needs to change:
     items.custom          the custom design
     items.pairs           the pairs edition
     forms.card            NFC card
     forms.clear_sticker   clear sticker
     forms.printed_sticker printed sticker
     forms.medallion       medallion

   delivery.fee: leave it null until the delivery price is set.
   While it is null the checkout shows the item total and says
   the delivery cost is confirmed before dispatch. Put a number
   here and every screen shows a final total instead.

   payment.vodafoneCash: the number customers transfer to.
   payment.fawryCode: leave it null while there is no live code,
   and the Fawry option stays hidden.
   ============================================================ */
window.ZEKRA_SHOP = {
    currency: 'EGP',

    items: {
        custom: { label: 'Zekra card, custom design', price: null },
        pairs: { label: 'Zekra Pairs edition', price: null }
    },

    forms: {
        card: null,
        clear_sticker: null,
        printed_sticker: null,
        medallion: null
    },

    delivery: {
        fee: null,
        window: '2-3 days',
        pendingNote: 'Confirmed before dispatch'
    },

    payment: {
        vodafoneCash: '01090672847',
        fawryCode: null
    },

    cities: [
        'Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Port Said', 'Suez',
        'Damietta', 'Dakahlia', 'Sharqia', 'Kafr El Sheikh', 'Gharbia',
        'Monufia', 'Beheira', 'Ismailia', 'Faiyum', 'Beni Suef', 'Minya',
        'Asyut', 'Sohag', 'Qena', 'Luxor', 'Aswan', 'Red Sea',
        'New Valley', 'Matrouh', 'North Sinai', 'South Sinai'
    ],

    /* the same governorates in Arabic, keyed by the value stored on the
       order: the page shows these, the order keeps the English key */
    citiesAr: {
        'Cairo': 'القاهرة',
        'Giza': 'الجيزة',
        'Alexandria': 'الإسكندرية',
        'Qalyubia': 'القليوبية',
        'Port Said': 'بورسعيد',
        'Suez': 'السويس',
        'Damietta': 'دمياط',
        'Dakahlia': 'الدقهلية',
        'Sharqia': 'الشرقية',
        'Kafr El Sheikh': 'كفر الشيخ',
        'Gharbia': 'الغربية',
        'Monufia': 'المنوفية',
        'Beheira': 'البحيرة',
        'Ismailia': 'الإسماعيلية',
        'Faiyum': 'الفيوم',
        'Beni Suef': 'بني سويف',
        'Minya': 'المنيا',
        'Asyut': 'أسيوط',
        'Sohag': 'سوهاج',
        'Qena': 'قنا',
        'Luxor': 'الأقصر',
        'Aswan': 'أسوان',
        'Red Sea': 'البحر الأحمر',
        'New Valley': 'الوادي الجديد',
        'Matrouh': 'مطروح',
        'North Sinai': 'شمال سيناء',
        'South Sinai': 'جنوب سيناء'
    },

    whatsapp: '201090672847'
};
