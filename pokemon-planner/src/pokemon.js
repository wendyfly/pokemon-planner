export const POKEMON_LIST = [
  { id: 25,  name: 'Pikachu',    color: '#F8D030', bg: '#FFFDE7' },
  { id: 4,   name: 'Charmander', color: '#F08030', bg: '#FFF3E0' },
  { id: 7,   name: 'Squirtle',   color: '#6890F0', bg: '#E3F2FD' },
  { id: 1,   name: 'Bulbasaur',  color: '#78C850', bg: '#E8F5E9' },
  { id: 39,  name: 'Jigglypuff', color: '#F8A8C8', bg: '#FCE4EC' },
  { id: 52,  name: 'Meowth',     color: '#C8A840', bg: '#FFF8E1' },
  { id: 54,  name: 'Psyduck',    color: '#F0C040', bg: '#FFFDE7' },
  { id: 133, name: 'Eevee',      color: '#C08040', bg: '#EFEBE9' },
  { id: 143, name: 'Snorlax',    color: '#708898', bg: '#ECEFF1' },
  { id: 94,  name: 'Gengar',     color: '#705898', bg: '#EDE7F6' },
  { id: 129, name: 'Magikarp',   color: '#F85888', bg: '#FCE4EC' },
  { id: 35,  name: 'Clefairy',   color: '#F8B8D8', bg: '#FCE4EC' },
  { id: 63,  name: 'Abra',       color: '#C8A860', bg: '#FFF8E1' },
  { id: 58,  name: 'Growlithe',  color: '#F0A040', bg: '#FFF3E0' },
  { id: 79,  name: 'Slowpoke',   color: '#F8A8C8', bg: '#FCE4EC' },
];

export const getPokemonSprite = (id) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

export const getPokemon = (id) =>
  POKEMON_LIST.find((p) => p.id === id) || POKEMON_LIST[0];
