/* ============================================================
   Zekra shop settings
   Everything the studio and the checkout need to quote a price
   lives here, in one file. Edit the values, not the code.

   price: the price of one card. The review screen, the checkout,
   the saved order and the receipt all read this one number, so
   there is nothing else to keep in step.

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

    // The price of one card, in the currency above.
    price: 200,

    items: {
        custom: { label: 'Zekra card, custom design' },
        pairs: { label: 'Zekra Pairs edition' }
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

    whatsapp: '201090672847'
};
