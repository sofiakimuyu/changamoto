import { ShieldCheck } from 'lucide-react'
import { CONTACT_EMAIL, PRIVACY_UPDATED } from '../lib/site'
import { navigate } from '../lib/router'
import { useLang } from '../lib/i18n'

// Privacy policy, written in Swahili and English; the page shows the one that
// matches the interface language. Update both together. It describes
// what the code actually collects — keep it in step with src/lib/analytics.ts,
// src/lib/auth.ts, src/lib/leaderboard.ts and supabase/*.sql. Have it reviewed
// by someone qualified before relying on it legally.

interface Section { sw: string; swBody: React.ReactNode; en: string; enBody: React.ReactNode }

const SECTIONS: Section[] = [
  {
    sw: 'Tunakusanya nini',
    swBody: (
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>Ukifungua akaunti:</strong> barua pepe yako, jina lako kamili na jina la mtumiaji.</li>
        <li><strong>Matokeo ya michezo:</strong> siku, mchezo, kama ulishinda, idadi ya majaribio na pointi — pamoja na jina la mtumiaji unaloonekana nalo ubaoni.</li>
        <li><strong>Kitambulisho cha kifaa:</strong> namba ya nasibu inayohifadhiwa kwenye kivinjari chako ili kuunganisha matokeo yako bila akaunti.</li>
        <li><strong>Takwimu za matumizi:</strong> kurasa unazofungua na michezo unayoanza au kumaliza, zikiunganishwa na kitambulisho cha kifaa na kipindi — si kwa jina wala barua pepe.</li>
        <li><strong>Kuzuia udanganyifu:</strong> unapowasilisha alama kwa mara ya kwanza bila akaunti, tunahifadhi alama ya siri (hash) ya anwani yako ya IP kwa siku mbili tu, kisha inafutwa. Anwani yenyewe haihifadhiwi.</li>
      </ul>
    ),
    en: 'What we collect',
    enBody: (
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>If you create an account:</strong> your email address, full name and username.</li>
        <li><strong>Game results:</strong> the day, game, whether you solved it, guesses and points — with the username shown on the leaderboard.</li>
        <li><strong>A device id:</strong> a random number kept in your browser so your results link together without an account.</li>
        <li><strong>Usage statistics:</strong> pages opened and games started or finished, linked to the device id and a session id — not to your name or email.</li>
        <li><strong>Anti-cheating:</strong> the first time you submit a score without an account we keep a one-way hash of your IP address for two days, then delete it. The address itself is never stored.</li>
      </ul>
    ),
  },
  {
    sw: 'Tunatumiaje',
    swBody: <p>Kuendesha michezo na ubao wa viongozi, kukutumia namba ya kuingia, kuzuia udanganyifu na matumizi mabaya, na kuelewa ni michezo ipi inapendwa. Hatuuzi data yako, hatuonyeshi matangazo, na hatushiriki data yako na watangazaji.</p>,
    en: 'How we use it',
    enBody: <p>To run the games and leaderboard, send your sign-in code, prevent cheating and abuse, and understand which games people enjoy. We do not sell your data, show ads, or share it with advertisers.</p>,
  },
  {
    sw: 'Kinachoonekana hadharani',
    swBody: <p>Jina la mtumiaji na pointi zako zinaonekana kwa kila mtu kwenye ubao wa viongozi. Jina lako kamili na barua pepe havionyeshwi kamwe.</p>,
    en: 'What is public',
    enBody: <p>Your username and points are visible to everyone on the leaderboard. Your full name and email are never shown.</p>,
  },
  {
    sw: 'Huduma tunazotumia',
    swBody: (
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>Supabase</strong> — huhifadhi akaunti, alama na takwimu, na hutuma barua pepe za kuingia.</li>
        <li><strong>Sentry</strong> — hupokea ripoti tovuti inapopata hitilafu: ujumbe wa hitilafu, ukurasa, na aina ya kivinjari na kifaa. Haipokei jina wala barua pepe yako.</li>
        <li><strong>GitHub Pages</strong> — huhifadhi tovuti; kama tovuti zote, huona anwani yako ya IP unapotembelea.</li>
      </ul>
    ),
    en: 'Services we use',
    enBody: (
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>Supabase</strong> — stores accounts, scores and statistics, and sends sign-in emails.</li>
        <li><strong>Sentry</strong> — receives a report when the site hits an error: the error message, the page, and your browser and device type. It never receives your name or email.</li>
        <li><strong>GitHub Pages</strong> — hosts the site; like any web host it sees your IP address when you visit.</li>
      </ul>
    ),
  },
  {
    sw: 'Data inahifadhiwa wapi na kwa muda gani',
    swBody: <p>Seva za huduma hizi zinaweza kuwa nje ya nchi yako. Data ya akaunti na alama huhifadhiwa hadi utakapofuta akaunti yako. Takwimu za matumizi hazina jina wala barua pepe na huhifadhiwa ili kuona mwenendo wa muda mrefu.</p>,
    en: 'Where and how long',
    enBody: <p>These services' servers may be outside your country. Account data and scores are kept until you delete your account. Usage statistics carry no name or email and are kept to see long-term trends.</p>,
  },
  {
    sw: 'Haki zako',
    swBody: (
      <p>
        Unaweza kufuta akaunti yako wakati wowote kutoka <button className="underline font-semibold" onClick={() => navigate('/profile')}>Wasifu</button> → “Futa akaunti”. Hii inafuta barua pepe, majina na alama zako zote papo hapo.
        Bila akaunti, “Futa data ya kifaa hiki” inafuta kila kitu kilichohifadhiwa kwenye kivinjari chako. Unaweza pia kuomba nakala ya data yako, kurekebishwa, au kufutwa kwa alama zilizowasilishwa bila akaunti kwa kutuandikia.
      </p>
    ),
    en: 'Your rights',
    enBody: (
      <p>
        You can delete your account at any time from <button className="underline font-semibold" onClick={() => navigate('/profile')}>Profile</button> → “Delete account”. This immediately erases your email, names and all your scores.
        Without an account, “Clear this device's data” removes everything stored in your browser. You can also ask us for a copy of your data, a correction, or deletion of scores submitted without an account by writing to us.
      </p>
    ),
  },
  {
    sw: 'Watoto',
    swBody: <p>Fumbo inafaa kwa umri wote, lakini akaunti ni kwa watu wenye umri wa miaka 13 au zaidi. Watoto wadogo wanaweza kucheza bila akaunti.</p>,
    en: 'Children',
    enBody: <p>Fumbo is suitable for all ages, but accounts are for people aged 13 or over. Younger children can play without an account.</p>,
  },
]

export default function PrivacyPage() {
  const en = useLang() === 'en'
  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-16">
      <div className="flex items-center gap-2 mb-1">
        <ShieldCheck className="w-6 h-6 text-ochre-500" />
        <h1 className="text-3xl font-black text-umber-700">{en ? 'Privacy Policy' : 'Sera ya Faragha'}</h1>
      </div>
      <p className="text-umber-400 text-sm mb-6">{en ? 'Updated' : 'Imesasishwa'} {PRIVACY_UPDATED}</p>

      <div className="space-y-4">
        {SECTIONS.map(s => (
          <section key={s.en} className="bg-white rounded-3xl p-5 shadow-card text-sm leading-relaxed">
            <h2 className="font-black text-umber-700 mb-2">{en ? s.en : s.sw}</h2>
            <div className="text-umber-600">{en ? s.enBody : s.swBody}</div>
          </section>
        ))}

        {CONTACT_EMAIL && (
          <section className="bg-white rounded-3xl p-5 shadow-card text-sm leading-relaxed">
            <h2 className="font-black text-umber-700 mb-2">{en ? 'Contact us' : 'Wasiliana nasi'}</h2>
            <p className="text-umber-600">
              <a className="underline font-semibold" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              {en ? ' — we’ll get back to you as quickly as we can.' : ' — tutakujibu haraka iwezekanavyo.'}
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
