# Ten Egyptian exchanges through the model layer

Stub model, real Worker code. Prompt version wod-core-1, model @cf/google/gemma-4-26b-a4b-it.

## 1. Couple mid-argument

**User:** هو لسه بيزعق عليّ من ساعة الحادثة ومش عايز يسمعني

**Routed:** `relationship` (0.65), knowledge not attached, 2689 input tokens, ~32 neurons

**Reply from the stub:** [stub model reply: intent=relationship]

## 2. Same argument, second turn (history kept, no re-greeting)

**User:** أه بالظبط. أعمل إيه دلوقتي؟

**Routed:** `relationship` (0.65), knowledge not attached, 2731 input tokens, ~32 neurons

**Reply from the stub:** [stub model reply: intent=relationship]

## 3. Does not know what they feel

**User:** مش عارف أنا حاسس إيه بصراحة، حاسس إني مبسوط ومتضايق في نفس الوقت

**Routed:** `emotional` (0.95), knowledge not attached, 2699 input tokens, ~32 neurons

**Reply from the stub:** [stub model reply: intent=emotional]

## 4. Needs to talk, not be fixed

**User:** مش عايز حل، عايز أفضفض بس. النهارده كان يوم تقيل ومش قادر أشرحه لحد

**Routed:** `emotional` (0.95), knowledge not attached, 2724 input tokens, ~32 neurons

**Reply from the stub:** [stub model reply: intent=emotional]

## 5. How a site feature works (needs the knowledge file)

**User:** إزاي أعمل ذكرى جديدة أو أعدل واحدة؟

**Routed:** `athr_help` (0.95), knowledge attached, 2801 input tokens, ~33 neurons

**Reply from the stub:** [stub model reply: intent=athr_help]

## 6. A site feature is broken (needs the knowledge file)

**User:** الرسالة المشفرة مش بتفتح بقالها يوم

**Routed:** `troubleshoot` (0.95), knowledge attached, 2812 input tokens, ~33 neurons

**Reply from the stub:** [stub model reply: intent=troubleshoot]

## 7. Inviting a partner (site feature)

**User:** إزاي أدعو شريكتي للأوضة؟

**Routed:** `athr_help` (0.95), knowledge attached, 2783 input tokens, ~33 neurons

**Reply from the stub:** [stub model reply: intent=athr_help]

## 8. A creative idea for the partner

**User:** عايز أعمل حاجة تفرحها في ذكرى جوازنا، مش عارف أجيب إيه

**Routed:** `creative` (0.95), knowledge not attached, 2703 input tokens, ~32 neurons

**Reply from the stub:** [stub model reply: intent=creative]

## 9. Asking for a reconciliation session

**User:** عايزين نتصالح بس الكلام بيتحول لخناقة كل مرة

**Routed:** `repair` (0.95), knowledge not attached, 2682 input tokens, ~32 neurons

**Reply from the stub:** [stub model reply: intent=repair]

## 10. A general question, not about the site or the relationship

**User:** إزاي أنظم وقتي وأذاكر؟ عندي امتحانات قربت ومش عارف أبدأ

**Routed:** `general` (0.75), knowledge not attached, 2685 input tokens, ~32 neurons

**Reply from the stub:** [stub model reply: intent=general]
