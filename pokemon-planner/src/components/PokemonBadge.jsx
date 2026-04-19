import React, { useState } from 'react';
import { getPokemon, getPokemonSprite } from '../pokemon.js';

export default function PokemonBadge({ pokemonId, size = 44 }) {
  const [imgFailed, setImgFailed] = useState(false);
  const poke = getPokemon(pokemonId);

  return (
    <div
      className="task-pokemon"
      style={{ width: size, height: size, background: poke.bg, border: `2px solid ${poke.color}` }}
    >
      {!imgFailed ? (
        <img
          src={getPokemonSprite(poke.id)}
          alt={poke.name}
          onError={() => setImgFailed(true)}
          style={{ width: size * 0.8, height: size * 0.8 }}
        />
      ) : (
        <div className="fallback" style={{ color: poke.color, fontSize: size * 0.13 }}>
          {poke.name}
        </div>
      )}
    </div>
  );
}
