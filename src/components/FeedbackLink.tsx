import { MessageCircle } from 'lucide-react'
import { useT } from '../lib/i18n'
import { CONTACT_EMAIL, feedbackMailto } from '../lib/site'

/**
 * A quiet "Got feedback?" line for the end of a game and the profile.
 *
 * The address is printed as well as linked: on a phone or shared computer with
 * no mail app set up, tapping a mailto link does nothing, and the player still
 * needs to see where to write.
 */
export default function FeedbackLink({ context, className = '' }: { context?: string; className?: string }) {
  const t = useT()
  return (
    <p className={`text-center text-sm text-umber-400 ${className}`}>
      <MessageCircle className="inline w-4 h-4 -mt-0.5 mr-1" aria-hidden="true" />
      {t('Una maoni au wazo? ', 'Got feedback or an idea? ')}
      <a href={feedbackMailto(context)} className="font-semibold text-ochre-600 underline underline-offset-2 break-all">
        {CONTACT_EMAIL}
      </a>
    </p>
  )
}
