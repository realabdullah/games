import type { Flavour } from '../flavour.ts';
import type { FakeItPack, FakeItPrompt } from '../types.ts';

const naijaItems: FakeItPrompt[] = [
	{
		category: 'Geography',
		prompt: 'Nigeria’s official name was reportedly suggested in 1897 by journalist _____.',
		answer: 'Flora Shaw',
		also: ['Shaw']
	},
	{
		category: 'Culture',
		prompt: 'The famous Benin bronze plaques originally decorated the royal palace of the _____.',
		answer: 'Oba of Benin',
		also: ['Oba']
	},
	{
		category: 'Cities',
		prompt: 'Before Abuja became the capital in 1991, Nigeria’s federal capital was _____.',
		answer: 'Lagos'
	},
	{
		category: 'Nature',
		prompt: 'The Yankari Game Reserve in Bauchi State is famous for its natural warm spring called _____.',
		answer: 'Wikki',
		also: ['Wikki Warm Springs', 'Wikki Spring']
	},
	{
		category: 'Food',
		prompt: 'In Yoruba cuisine, black-eyed peas steamed in leaves are called _____.',
		answer: 'Moi Moi',
		also: ['Moin Moin']
	},
	{
		category: 'Language',
		prompt: 'In Nigerian Pidgin, the phrase “no wahala” simply means no _____.',
		answer: 'problem',
		also: ['trouble', 'worry']
	},
	{
		category: 'Music',
		prompt: 'Fela Kuti’s famous Lagos nightclub was originally called the Afro-Spot before being renamed The _____.',
		answer: 'Shrine',
		also: ['Afrika Shrine', 'New Afrika Shrine']
	},
	{
		category: 'History',
		prompt: 'The ancient terracotta sculptures found near Jos belong to the _____ culture.',
		answer: 'Nok'
	},
	{
		category: 'Landmarks',
		prompt: 'The massive monolith Zuma Rock sits just outside Abuja in _____ State.',
		answer: 'Niger'
	},
	{
		category: 'Sports',
		prompt: 'Before adopting “Super Eagles” in 1994, Nigeria’s men’s national football team was called the _____ Eagles.',
		answer: 'Green'
	},
	{
		category: 'Literature',
		prompt: 'In 1986, _____ became the first African writer to win the Nobel Prize in Literature.',
		answer: 'Wole Soyinka',
		also: ['Soyinka']
	},
	{
		category: 'Transport',
		prompt: 'The yellow commercial minibuses of Lagos get the name “Danfo” from a Yoruba phrase meaning “_____”.',
		answer: 'stand alone',
		also: ['stay alone']
	},
	{
		category: 'Nature',
		prompt: 'Nigeria’s highest point, Chappal Waddi, is located in _____ State.',
		answer: 'Taraba'
	},
	{
		category: 'Currency',
		prompt: 'The name “Naira” was coined by Chief Obafemi Awolowo by shortening the word _____.',
		answer: 'Nigeria'
	},
	{
		category: 'Currency',
		prompt: 'On the ₦1,000 note, the two former Central Bank governors pictured are Aliyu Mai-Bornu and Clement _____.',
		answer: 'Isong'
	},
	{
		category: 'Food',
		prompt: 'Ogbono soup gets its signature thick, stretchy texture from ground _____ seeds.',
		answer: 'wild mango',
		also: ['bush mango', 'irvingia']
	},
	{
		category: 'Festivals',
		prompt: 'The Osun-Osogbo Sacred Grove, a UNESCO World Heritage site, honours the Yoruba goddess of the _____.',
		answer: 'river',
		also: ['water', 'osun river']
	},
	{
		category: 'Geography',
		prompt: 'Lokoja in Kogi State is known as the Confluence Town because the Niger meets the _____ River there.',
		answer: 'Benue'
	},
	{
		category: 'Music',
		prompt: 'In traditional Yoruba talking drums, squeezing the leather cords changes the drum’s _____.',
		answer: 'pitch',
		also: ['tone']
	},
	{
		category: 'History',
		prompt: 'Queen Amina, the 16th-century warrior ruler, led the Hausa city-state of _____.',
		answer: 'Zazzau',
		also: ['Zaria']
	},
	{
		category: 'Film',
		prompt: 'The 1992 home-video hit often credited with launching modern Nollywood was titled “Living in _____”.',
		answer: 'Bondage'
	},
	{
		category: 'Food',
		prompt: 'Classic Hausa kilishi is thinly sliced beef marinated in spices and _____ paste before sun-drying.',
		answer: 'peanut',
		also: ['groundnut']
	},
	{
		category: 'Science',
		prompt: 'Nigeria launched its first Earth-observation satellite, NigeriaSat-1, into orbit in _____.',
		answer: '2003'
	},
	{
		category: 'Art',
		prompt: 'Traditional Adire cloth in Abeokuta gets its deep blue colour from fermented _____ leaves.',
		answer: 'indigo'
	},
	{
		category: 'Architecture',
		prompt: 'The Great Mosque and ancient city walls of _____ were once surrounded by over 16 kilometres of earthworks.',
		answer: 'Kano'
	},
	{
		category: 'Landmarks',
		prompt: 'The Olumo Rock in Abeokuta served as a natural fortress for the _____ people in the 19th century.',
		answer: 'Egba'
	},
	{
		category: 'Sports',
		prompt: 'Chioma Ajunwa won Nigeria’s first individual Olympic gold medal in 1996 in the _____ jump.',
		answer: 'long'
	},
	{
		category: 'Food',
		prompt: 'Efo riro literally translates from Yoruba to English as “_____ vegetable”.',
		answer: 'stirred',
		also: ['mixed']
	},
	{
		category: 'Festivals',
		prompt: 'The annual Argungu Festival in Kebbi State is famous for bare-handed _____.',
		answer: 'fishing'
	},
	{
		category: 'Nature',
		prompt: 'The longest canopy walkway in Africa is suspended above the trees at _____ Conservation Centre in Lagos.',
		answer: 'Lekki'
	},
	{
		category: 'History',
		prompt: 'The 13th-century Igbo-Ukwu excavations revealed intricate ceremonial vessels cast in _____.',
		answer: 'bronze',
		also: ['leaded bronze']
	},
	{
		category: 'Music',
		prompt: 'King Sunny Adé helped popularise the Jùjú genre worldwide using the Hawaiian _____ guitar.',
		answer: 'steel',
		also: ['pedal steel']
	},
	{
		category: 'Places',
		prompt: 'Obudu Mountain Resort in Cross River State is located near the border with _____.',
		answer: 'Cameroon'
	},
	{
		category: 'Games',
		prompt: 'The traditional Nigerian board game Ayo is played on a carved wooden board with _____ pits.',
		answer: '12',
		also: ['twelve']
	},
	{
		category: 'Drinks',
		prompt: 'Zobo is brewed from dried red _____ calyces.',
		answer: 'hibiscus',
		also: ['sorrel']
	},
	{
		category: 'Culture',
		prompt: 'The Eyo Festival masqueraders in Lagos always wear flowing _____ robes and carry tall staffs.',
		answer: 'white'
	},
	{
		category: 'Nature',
		prompt: 'Cross River National Park is one of the last homes of the endangered Cross River _____.',
		answer: 'gorilla'
	},
	{
		category: 'History',
		prompt: 'Nigeria became a republic in 1963, three years after gaining independence in _____.',
		answer: '1960'
	},
	{
		category: 'Food',
		prompt: 'Banga soup, popular across the Niger Delta, is made from the extract of _____ fruit.',
		answer: 'palm',
		also: ['oil palm']
	},
	{
		category: 'Language',
		prompt: 'The Igbo greeting “Kedu?” means “How are _____?”.',
		answer: 'you'
	},
	{
		category: 'Education',
		prompt: 'Founded in 1948, Nigeria’s oldest university is the University of _____.',
		answer: 'Ibadan'
	},
	{
		category: 'Weather',
		prompt: 'The dry, dusty Harmattan wind blows across Nigeria from the _____ Desert.',
		answer: 'Sahara'
	},
	{
		category: 'Literature',
		prompt: 'Chinua Achebe’s 1958 classic “Things Fall Apart” centres on a warrior named _____.',
		answer: 'Okonkwo'
	},
	{
		category: 'Food',
		prompt: 'Ofada rice is traditionally served wrapped in broad _____ leaves for extra aroma.',
		answer: 'uma',
		also: ['ewe eran', 'banana']
	},
	{
		category: 'Sports',
		prompt: 'In 1996, Nigeria’s men’s football team won Olympic gold in Atlanta by beating _____ 3–2 in the final.',
		answer: 'Argentina'
	}
];

const globalItems: FakeItPrompt[] = [
	{
		category: 'Animals',
		prompt: 'An octopus has three hearts and _____ blood.',
		answer: 'blue'
	},
	{
		category: 'Food',
		prompt: 'Before turning bright orange in the 17th century, most carrots were _____ or yellow.',
		answer: 'purple'
	},
	{
		category: 'Space',
		prompt: 'A day on Venus is longer than a Venusian _____.',
		answer: 'year'
	},
	{
		category: 'Animals',
		prompt: 'A group of flamingos is called a _____.',
		answer: 'flamboyance'
	},
	{
		category: 'Tech',
		prompt: 'The tiny plastic or metal tip at the end of a shoelace is called an _____.',
		answer: 'aglet'
	},
	{
		category: 'History',
		prompt: 'In 1932, the Australian military famously fought an unsuccessful campaign against flocks of _____.',
		answer: 'emus'
	},
	{
		category: 'Nature',
		prompt: 'Bananas are botanically classified as _____ while strawberries are not.',
		answer: 'berries'
	},
	{
		category: 'Food',
		prompt: 'Sealed jars of _____ found in ancient Egyptian tombs are still edible thousands of years later.',
		answer: 'honey'
	},
	{
		category: 'Animals',
		prompt: 'Wombat droppings are uniquely shaped like _____.',
		answer: 'cubes',
		also: ['squares']
	},
	{
		category: 'Science',
		prompt: 'The Eiffel Tower can grow about 15 centimetres taller in summer due to thermal _____.',
		answer: 'expansion'
	},
	{
		category: 'Language',
		prompt: 'The dot above a lowercase “i” or “j” is called a _____.',
		answer: 'tittle'
	},
	{
		category: 'Animals',
		prompt: 'Sea otters hold _____ while sleeping so they do not drift apart.',
		answer: 'hands',
		also: ['paws']
	},
	{
		category: 'Geography',
		prompt: 'Canada has more natural _____ than the rest of the world combined.',
		answer: 'lakes'
	},
	{
		category: 'Body',
		prompt: 'The only part of the human body that cannot heal itself is a _____.',
		answer: 'tooth',
		also: ['teeth']
	},
	{
		category: 'Food',
		prompt: 'In the 1830s, tomato ketchup was briefly sold as a _____.',
		answer: 'medicine',
		also: ['cure']
	},
	{
		category: 'Animals',
		prompt: 'A snail can sleep continuously for up to _____ years during a drought.',
		answer: 'three',
		also: ['3']
	},
	{
		category: 'Inventions',
		prompt: 'Bubble wrap was originally invented in 1957 to be textured _____.',
		answer: 'wallpaper'
	},
	{
		category: 'Space',
		prompt: 'Because there is no wind or water, astronauts’ footprints on the Moon could last for _____ of years.',
		answer: 'millions'
	},
	{
		category: 'Animals',
		prompt: 'The fingerprints of a _____ are so close to a human’s that they can confuse crime-scene checks.',
		answer: 'koala'
	},
	{
		category: 'Food',
		prompt: 'White chocolate contains cocoa butter but zero cocoa _____.',
		answer: 'solids',
		also: ['powder']
	},
	{
		category: 'History',
		prompt: 'Oxford University is older than the _____ Empire by more than two centuries.',
		answer: 'Aztec'
	},
	{
		category: 'Animals',
		prompt: 'Cows tend to have _____ friends and get stressed when separated from them.',
		answer: 'best'
	},
	{
		category: 'Nature',
		prompt: 'Sharks have existed on Earth longer than _____ have.',
		answer: 'trees'
	},
	{
		category: 'Tech',
		prompt: 'The first computer mouse, built by Douglas Engelbart in 1964, had a shell made of _____.',
		answer: 'wood'
	},
	{
		category: 'Geography',
		prompt: 'Scotland’s official national animal is the _____.',
		answer: 'unicorn'
	},
	{
		category: 'Space',
		prompt: 'On Saturn and Jupiter, intense pressure can turn atmospheric carbon into falling _____ rain.',
		answer: 'diamond'
	},
	{
		category: 'Animals',
		prompt: 'Dolphins give each other unique signature _____ that work like names.',
		answer: 'whistles'
	},
	{
		category: 'Sports',
		prompt: 'Until 1948, the Olympic Games awarded medals for painting, music, and _____.',
		answer: 'architecture',
		also: ['literature', 'sculpture']
	},
	{
		category: 'Food',
		prompt: 'Peanuts are not true nuts; they grow underground as _____.',
		answer: 'legumes',
		also: ['beans']
	},
	{
		category: 'Science',
		prompt: 'Under certain conditions, hot water can freeze faster than cold water, known as the _____ effect.',
		answer: 'Mpemba'
	},
	{
		category: 'Animals',
		prompt: 'A polar bear’s fur is actually transparent, and its skin underneath is _____.',
		answer: 'black'
	},
	{
		category: 'Nature',
		prompt: 'The giant sequoia tree needs forest _____ to open its cones and release seeds.',
		answer: 'fire',
		also: ['heat']
	},
	{
		category: 'History',
		prompt: 'Cleopatra lived closer in time to the first Moon landing than to the building of the Great _____.',
		answer: 'Pyramid',
		also: ['Pyramids']
	},
	{
		category: 'Food',
		prompt: 'Nutmeg in large doses acts as a mild _____, though in tiny amounts it is just a spice.',
		answer: 'hallucinogen'
	},
	{
		category: 'Animals',
		prompt: 'Hummingbirds are the only birds capable of flying _____.',
		answer: 'backwards',
		also: ['backward']
	},
	{
		category: 'Tech',
		prompt: 'The “@” symbol is nicknamed “little _____” in Danish and Swedish.',
		answer: 'trunk',
		also: ['elephant trunk', 'snabel']
	},
	{
		category: 'Geography',
		prompt: 'The shortest commercial flight in the world, between two Scottish islands, lasts under _____ minutes.',
		answer: 'two',
		also: ['2']
	},
	{
		category: 'Body',
		prompt: 'Humans share roughly 60 percent of their DNA with _____.',
		answer: 'bananas'
	},
	{
		category: 'Animals',
		prompt: 'Sloths can hold their breath underwater longer than _____ can.',
		answer: 'dolphins'
	},
	{
		category: 'Food',
		prompt: 'Fresh cranberries bounce like tiny rubber balls when they are _____.',
		answer: 'ripe'
	},
	{
		category: 'History',
		prompt: 'The shortest war in recorded history, between Britain and Zanzibar in 1896, lasted about _____ minutes.',
		answer: '38',
		also: ['forty', '40']
	},
	{
		category: 'Nature',
		prompt: 'Bamboo can grow nearly one _____ in a single day under ideal conditions.',
		answer: 'metre',
		also: ['meter']
	},
	{
		category: 'Inventions',
		prompt: 'Play-Doh was originally invented in the 1930s as a cleaner for _____.',
		answer: 'wallpaper'
	},
	{
		category: 'Animals',
		prompt: 'Male seahorses are the ones that carry and give birth to the _____.',
		answer: 'babies',
		also: ['young', 'offspring']
	},
	{
		category: 'Language',
		prompt: 'The fear of long words is ironically named hippopotomonstrosesquippedalio_____.',
		answer: 'phobia'
	}
];

export const fakeItPacks: Record<Flavour, FakeItPack> = {
	naija: { id: 'fakeit-naija', title: 'Naija', items: naijaItems },
	global: { id: 'fakeit-global', title: 'Global', items: globalItems }
};
