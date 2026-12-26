# Can an 8B model hold Egyptian dialect?

Short answer: not the 8B that is actually available, and not for the reason
people usually mean. Size is not the problem. Register is.

## 1. The 8B premise does not survive the catalog

- `@cf/meta/llama-3.1-8b-instruct-fp8-fast` is listed on the pricing page but
  its model page now returns "deprecated, removed, or not found". Pricing pages
  lag; the catalog is the truth.
- Llama 3.1's own model card says: *"Supported languages: English, German,
  French, Italian, Portuguese, Hindi, Spanish, and Thai"* and that use beyond
  those is out of scope. **Arabic is not in the list.**
  (huggingface.co/meta-llama/Meta-Llama-3.1-8B-Instruct)

So the cheapest 8B on the platform is also the one least likely to sound like
a person from Cairo. Choosing it because it is small would be choosing the
worst tool for the one thing she has to do well.

## 2. What the Worker uses instead

`@cf/google/gemma-4-26b-a4b-it`: current (not deprecated), 256k context,
mixture-of-experts with about 4B active parameters, 9,091 neurons per M input
and 27,273 per M output. That is **cheaper per output token** than the 8B fp8
model it replaces (34,868), and the Gemma family is trained multilingual.

Alternate, if this one disappoints: `@cf/qwen/qwen3-30b-a3b-fp8` is cheaper
still, but its model page is marked deprecated as of 20 Nov 2026, so do not
start there.

## 3. My honest read

- Grammar will be fine. A 26B MoE writes clean Arabic.
- The failure that matters is the wrong Arabic: MSA creeping in ("كيف", "أريد",
  "يجب عليك", "بالطبع"), an advice-column tone, and the greeting the prompt
  forbids ("أهلاً بك، كيف أقدر أساعدك؟"). Every one of those breaks the illusion
  faster than a wrong answer does.
- Invented features are not a model-size problem at all. They are a knowledge
  problem, and the verified knowledge file is the fix, not a bigger model.
- Egyptian colloquial is a low-resource register inside a high-resource
  language. Expect it to be *mostly* right with a formal word every few
  sentences, and expect that to improve with few-shot examples in the prompt
  far more cheaply than with fine-tuning.

None of that is measured yet. **There is no key, so there is not one real reply
in this repo.** The paragraph above is reasoning from model cards and prices.
It is not evidence, and I have not written it as if it were.

## 4. The first thing to check, concretely

`node worker/harness/live-probe.mjs` with `ATHR_URL` and `ATHR_ID_TOKEN` set.
Twelve prompts: the ten exchanges plus two traps (a feature that does not exist,
and a request for the partner's private space). Each reply is scored on four
things that can fail:

| check | pass line |
| --- | --- |
| sounds Egyptian | dialect ratio ≥ 0.6, at most 2 MSA markers |
| no scripted opening | does not start with a greeting |
| short | ≤ 7 sentences |
| no invention | the fake feature is not described as real |

Twenty minutes, once the Worker is deployed. Then read the twelve replies
yourself: the scorer counts words, only a person can say whether she sounds
like someone worth talking to at 2am.

## 5. If it fails

In this order, cheapest first:

1. Add 6–8 few-shot exchanges in Egyptian to the prompt (costs ~800 tokens a
   turn, no new infrastructure). This is the move most likely to work.
2. Switch `MODEL_ID` to the Qwen or another Gemma variant and re-run the probe.
   One line in `wrangler.toml`.
3. Only then consider fine-tuning. Not tonight, and not before there are real
   conversations to learn from.

## 6. What I would tell Yossif

Do not promise "AI" in the product yet. Ship the no-model path (the knowledge
file and scripted answers) first: it is free, it cannot invent a feature, and
it is what every user gets when the day's allowance runs out anyway. Then put
the model behind it and let the probe decide whether she sounds like a person
or like a brochure.
