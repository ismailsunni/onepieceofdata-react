import { useState } from 'react'
import { getCharacterImageUrl } from '../../utils/characterImage'

/** Round character portrait, falling back to initials when there's no image. */
export default function CharacterAvatar({
  id,
  name,
  className = 'w-16 h-16 border-2 shadow-sm text-sm',
}: {
  id: string
  name: string | null
  className?: string
}) {
  const [errored, setErrored] = useState(false)
  return (
    <div
      className={`shrink-0 rounded-full overflow-hidden border-gray-200 bg-gray-100 ${className}`}
    >
      {!errored ? (
        <img
          src={getCharacterImageUrl(id)}
          alt={name || 'Character portrait'}
          loading="lazy"
          onError={() => setErrored(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-blue-600 text-white font-bold">
          {(name || '?').slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  )
}
