import {
  LETTER_VALUES,
  MAX_CASE_USED,
  MAX_EDITS,
  MAX_SHED,
  MAX_WEDGES,
  MAX_WORD_LEN,
  MIN_WORD_LEN,
} from './config.js';

const RAW_LINES = [
  'able ably abut ache ached aches acid acids acre acres act acted actor acts acute adapt add added adder adds adept admit adopt adore adorn adult affix after again agate agent agile aging agony agree ahead aid aided aide aides aids ail ailed ails aim aimed aims air aired airs airy aisle ajar akin alarm album alder alert algae alias alibi alien align alike alive all alley allot allow alloy ally aloft alone along aloof aloud alpha altar alter amber amend amid amiss among ample amply amuse angel anger angle angry angst ankle annex annoy anvil apart apple apply apron aptly arbor arena argue arise armor aroma arose array arrow arson art arts artsy ascot ashen ashes aside ask asked asks aspen asset atlas atoll atom atoms atone attic audio audit augur aunt aunts aura aural auto avail avert avid avoid await awake award aware awash away awe awed awful awoke axial axiom axis axle axles azure',
  'babe babes baby back backs bacon badge badly bagel baggy bail bails bait baits bake baked baker bakes bald bale baled bales balk balks ball balls balm balms balmy banal band bands bane bang bangs banjo bank banks bar barb barbs bard bards bare bared barer bares barge bark barks barn barns baron basal base based baser bases basic basil basin basis bask basks bass baste batch bath bathe baths baton bat bats bawl bawls bay bays beach bead beads beady beak beaks beam beams bean beans bear beard bears beast beat beats beau beck bed beds beech beef beefs beefy been beep beeps beer beers beet beets began beget begin begs begun beige being belay belch belie bell belle bells belly below belt belts bench bend bends bent beret berry berth beset best bests bet beta bets bevel bezel bias bible bicep bid bide bides bids big bike biked biker bikes bile bill bills bin bind binds binge bingo birch bird birds birth bison bit bite biter bites bits bitty blab black blade blame bland blank blare blast blaze bleak bleat bleed blend bless blew blimp blind blink blip blips bliss blitz bloat blob blobs block blond blood bloom blot blots blow blown blows blue bluer blues bluff blunt blur blurb blurs blurt blush boa boar board boars boast boat boats bob bobs bode boded bodes body bog bogs bogus boil boils bold bolt bolts bomb bombs bond bonds bone boned bones bongo bonus bony boo book books boom booms boon boons boost boot booth boots bore bored borer bores born borne bosom boss bossy botch both bots bough bound bout bouts bow bowed bowel bower bowls box boxed boxer boxes boy boys brace brad brads brag brags braid brain brake brand brash brass brat brats brave bravo brawl brawn bray brays braze bread break bream breed brew brews briar bribe brick bride brief brier brig brigs brim brims brine bring brink briny brisk broad broil broke brood brook broom broth brown brow brows brunt brush brute buck bucks bud buddy budge buds buff buffs bug buggy bugle bugs build built bulb bulbs bulge bulk bulks bulky bull bulls bully bump bumps bumpy bun bunch bunk bunks bunny buns bunt bunts buoy buoys burly burn burns burnt burp burps burr burrs burro burst bus bush bushy buss bust busts busy but buts butt butte butts buy buyer buys buzz byes bylaw byway',
  'cab cabal cabin cable cabs cacao cache cacti caddy cadet cafe cafes cage caged cages cagy cairn cake caked cakes calf call calls calm calms calve camel cameo camp camps campy can canal candy cane caned canes canny canoe canon cans cant canto cants cap cape caped caper capes caps car carat card cards care cared carer cares cargo carol carp carps carry cars cart carts carve case cased cases cash casks cast caste casts cat catch cater cats catty caulk cause cave caved caver caves cavil caw caws cease cedar cede ceded cedes ceil cell cello cells cent cents chafe chaff chain chair chalk champ chant chaos chap chaps chard charm chart chase chasm chat chats cheap cheat check cheek cheer chef chefs chess chest chew chews chewy chick chide chief child chili chill chime chimp chin china chine chins chip chips chirp chive chock choir choke chomp chop chops chord chore chose chow chows chuck chug chugs chum chums chunk churn chute cider cigar cinch circa cite cited cites civic civil clack clad claim clam clamp clams clan clang clank clans clap claps clash clasp class claw claws clay clays clean clear cleat cleft clerk click cliff climb clime cling clink clip clips cloak clock clod clods clog clogs clone close cloth cloud clout clove clown club clubs cluck clue clued clues clump clung clunk coach coal coals coast coat coats coax cob cobra cobs cocoa cod code coded coder codes codex cods coed cog cogs coil coils coin coins coke cold colds colic colon color colt colts coma comas comb combs come comer comes comet comfy comic comma con conch condo cone coned cones conga conic cons coo cook cooks cool cools coop coops coot cope coped copes cops copy coral cord cords core cored corer cores corgi cork corks corn corns corny corps cost costs cosy cot cote cots couch cough could count coup coupe coups court cove coved coven cover coves covet covey cow cowed cower cowl cowls cows coyly cozy crab crabs crack craft crag crags cram cramp crams crane crank crash crass crate crave crawl craze crazy creak cream credo creed creek creel creep creme crepe crept cress crest crew crews crib cribs crick cried crier cries crime crimp crisp croak crock croft crone crony crook croon crop crops cross crowd crown crows crud crude cruel cruet crumb crump crush crust crux cry crypt cub cube cubed cubes cubic cubit cubs cud cue cued cues cuff cuffs cull culls cult cults cup cupid cups cur curb curbs curd curds cure cured curer cures curio curl curls curly curry curs curse curve curvy cusp cusps cuss cut cute cuter cuts cyber cycle cynic cyst cysts',
  'dab dabs dad dado dads daffy daft daily dairy daisy dale dales dally dam dame dames damn damns damp damps dams dance dandy dang dank dare dared darer dares dark darks darn darns dart darts dash data date dated dater dates datum daub daubs daunt dawn dawns day days daze dazed dazes dead deaf deal dealt dean deans dear dears death debar debit debt debts debug debut decal decay deck decks decor decoy decry deed deeds deem deems deep deeps deer defer defog defy deify deign deity delay deli delis dell dells delta delve demo demon demos demur den denim dens dense dent dents deny depot depth derby desk desks deter detox deuce devil dewy dial dials diary dice diced dicer dices dicey did die died dier dies diet diets dig digit digs dike dikes dill dills dim dime dimes dims din dine dined diner dines ding dingo dings dingy dinky dino dins dint dints dip dips dire dirge dirk dirks dirt dirty disco discs dish disk disks ditch ditto ditty diva divan divas dive dived diver dives divot divvy dizzy doc dock docks docs dodge dodgy dodo doe doer doers does doff dog dogma dogs doily doing dole doled doles doll dolls dolly dolt dolts dome domed domes don done dong dongs donor dons donut doom dooms door doors dope doped doper dopes dopey dork dorks dorm dorms dose dosed doses dot dote doted dotes doth dots dotty doubt dough douse dove doves dowdy dowel dower down downs downy dowry dowse doze dozed dozen dozer dozes drab draft drag drags drain drake drama drank drape draw drawl drawn draws dray drays dread dream drear dreg dregs dress drew drier dries drift drill drink drip drips drive droit droll drone drool droop drop drops dross drove drown drub drug drugs druid drum drums drunk dry dryer dryly dual dub dubs duck ducks duct ducts dud dude dudes duds due duel duels duet duets duff dug duke dukes dull dully dulse dumb dummy dump dumps dumpy dun dunce dune dunes dung dunks duns duo dupe duped duper dupes dusk dusky dust dusts dusty dutch duty duvet dwarf dwell dwelt dye dyed dyer dyes dying',
  'each eager eagle ear eared earl earls earn earns ears earth ease eased easel eases east easy eat eaten eater eats eave eaves ebb ebbed ebbs ebony echo eclat eddy edge edged edger edges edgy edict edify edit edits eel eels eerie egg egged eggs egret eider eight eject eke eked ekes elate elbow elder elect elegy elf elfin elide elite elk elks ell elm elms elope elude elves email embed ember emcee emend emery emir emirs emit emits emote empty emu emus enact end ended ender ends endow enemy enjoy ennui ensue enter entry envoy envy eon eons epic epics epoch epoxy equal equip era erase erect erg ergs ergo erode err erred error errs erupt essay ester ether ethic ethos etude evade eve even evens event ever every evict evil evils evoke ewe ewes exact exalt exam exams excel exert exile exist exit exits expat expel extol extra exude exult eye eyed eying eyrie',
  'fable face faced facet faces fact facts fad fade faded fades fads fail fails fain faint fair fairs fairy faith fake faked faker fakes fall falls false fame famed fan fancy fang fangs fans far farce fare fared fares farm farms faro fast fasts fat fatal fate fated fates fats fatty fault fauna faun fauns favor fawn fawns fax faze fazed fazes fear fears feast feat feats fed feds fee feed feeds feel feels fees feet feign feint fell fella fells felon felt felts femur fen fence fend fends fens feral fern ferns ferry fest fetal fetch fete feted fetes fetid fetus feud feuds fever few fewer fez fiat fib fiber fibre fibs ficus fid fief fiefs field fiend fiery fife fifes fifth fifty fig fight figs filch file filed filer files filet fill fills filly film films filmy filth fin final finch find finds fine fined finer fines finis fink finks finny fins fir fire fired firer fires firm firms firs first firth fish fishy fist fists fit fits five fiver fives fix fixed fixer fixes fizz fizzy fjord flab flack flag flags flail flair flak flake flaky flam flame flank flap flaps flare flash flask flat flats flaw flaws flax flay flays flea fleas fleck fled flee fleet flesh flex flick flied flier flies fling flint flip flips flirt flit flits float flock floe floes flog flogs flood floor flop flops flora floss flour flout flow flown flows flu flub flubs flue flues fluff fluid fluke fluky flume flung flunk flush flute flux fly flyer foal foals foam foams foamy fob fobs focal focus fodder fog fogey fogs fogy foil foils foist fold folds folk folks folly fond font fonts food foods fool fools foot foots fop fops for foray force ford fords fore forge forgo fork forks form forms fort forte forth forts forum foul fouls found fount four fours fowl fowls fox foxed foxes foxy foyer frail frame franc frank fraud fray frays freak free freed freer frees fresh fret frets friar fried frier fries frill frisk fritz frock frog frogs from frond front frost froth frown froze fruit frump fry fryer fudge fuel fuels fugal fugue full fully fume fumed fumes fun fund funds fungi funk funks funky funny fur furor furry furs furze fuse fused fuses fuss fussy fusty fuzzy',
  'gab gable gabs gad gads gaff gaffe gaffs gag gage gaged gages gags gaily gain gains gait gaits gal gala galas gale gales gall galls galop gam game gamed gamer games gamey gamma gamut gams gamy gang gangs gap gape gaped gapes gaps gar garb garbs gas gash gasp gasps gassy gate gated gates gator gaud gaudy gauge gaunt gauze gauzy gave gavel gawk gawks gawky gay gayly gaze gazed gazer gazes gear gears gecko gee geek geeks geeky geese gel geld gelds gelid gels gem gems gene genes genie genre gent gents genus geode germ germs get gets ghee ghost ghoul giant gibe gibed gibes giddy gift gifts gig gigs gild gilds gill gills gilt gimme gimp gimps gin gingko gins gird girds girl girls girly girt girth gist gists give given giver gives gizmo glace glad glade glads glam gland glare glary glass glaze glazy gleam glean glebe glee glees glen glens glib glide glint glitz gloat glob globe globs gloom glory gloss glove glow glows glue glued gluer glues gluey glum glums glut gluts glyph gnarl gnash gnat gnats gnaw gnaws gnome gnomes gnu gnus goad goads goal goals goat goats gob gobs god godly gods goer goers goes gofer going gold golds golem golf golfs golly gone goner gong gongs goo good goods goody gooey goof goofs goofy goon goons goose goosy gore gored gores gorge gorse gory gosh got gouge gourd gout gouts gouty gown gowns grab grabs grace grade grads graft grail grain gram gramp grams grand grant grape graph grasp grass grate grave gravy gray grays graze great grebe greed greek green greet grew grey greys grid grids grief grill grime grimy grin grind grins grip gripe grips grist grit grits groan groat groin groom grope gross group grout grove grow growl grown grows grub grubs gruel gruff grump grunt guano guard guava guess guest guide guild guile guilt guise gulch gulf gulfs gull gulls gully gulp gulps gum gumbo gummy gums gun gunk gunky gunny guns guru gurus gush gushy gust gusts gusty gut guts gutsy guy guyed guys gym gyms gyro gyros',
  'habit hack hacks had haft hafts hag hags haiku hail hails hair hairs hairy hake hale haled haler hales half hall halls halo halos halt halts halve ham hame hams hand hands handy hang hangs hank hanks hanky hap haply happy hard hards hardy hare hared hares hark harks harm harms harp harps harpy harry harsh hart harts has hash hasp hasps hast haste hasty hat hatch hate hated hater hates hath hats haul hauls haunt haute have haven haves havoc haw hawk hawks haws hay hayed hays haze hazed hazel hazer hazes hazy head heads heady heal heals heap heaps hear heard hears heart heat heath heats heave heavy heck hedge heed heeds heel heels heft hefts hefty heir heirs held helix hello helm helms help helps hem hemp hemps hems hen hence henna hens her herb herbs herd herds here hero heron hers hertz hew hewed hewer hewn hews hex hexed hexes hey hick hicks hid hide hided hider hides high highs hike hiked hiker hikes hill hills hilly hilt hilts him hind hinds hinge hint hints hip hippo hippy hips hire hired hirer hires his hiss hist hit hitch hits hive hived hives hoar hoard hoary hoax hob hobby hobo hobos hobs hock hocks hod hods hoe hoed hoer hoes hog hogs hoist hoke hokey hold holds hole holed holes holey holly holm holt home homed homer homes homey homy hone honed honer hones honey honk honks honky honor hood hoods hooey hoof hoofs hook hooks hooky hoop hoops hoot hoots hop hope hoped hoper hopes hops horde horn horns horny horse horsy hose hosed hoses host hosts hot hotel hotly hots hound hour hours house hove hovel hover how howdy howl howls hoy hub hubby hubs huck hued hues huff huffs huffy hug huge huger hugs hula hulas hulk hulks hulky hull hulls hum human humid humor hump humph humps humpy hums humus hunch hung hunk hunks hunky hunt hunts hurl hurls hurry hurt hurts hush husk husks husky hussy hutch hydra hydro hyena hying hymn hymns hype hyped hyper hypes hypo hypos',
  'iamb iambs ibex ibis ice iced icier icies icily icing icon icons icky idea ideal ideas idiom idiot idle idled idler idles idly idol idols idyl idyll iffy igloo ilk ill ills image imago imam imams imbed imbue imp impel imply imps inane inapt inbox incur index indie inept inert infer infix info infra ingot ink inked inker inks inky inlay inlet inn inner inns input inset inter into intro inure ionic iota iotas irate ire ired ires irk irked irks iron irons irony isle isles islet ism isms issue itch itchy item items its ivory ivy',
  'jab jabs jack jacks jade jaded jades jag jags jail jails jake jam jamb jambs jams jape japed japes jar jars jaunt jaw jawed jaws jay jays jazz jazzy jean jeans jeep jeeps jeer jeers jeez jell jello jells jelly jenny jerk jerks jerky jest jests jet jets jetty jewel jib jibe jibed jibes jibs jiff jiffy jig jigs jilt jilts jimmy jingo jink jinks jinn jinni jinx jive jived jives job jobs jock jocks joey jog jogs john johns join joins joint joist joke joked joker jokes jokey jolly jolt jolts josh joss jot jots joule joust jowl jowls jowly joy joyed joys judge judo jug jugs juice juicy juju juke juked jukes julep jumbo jump jumps jumpy junco june junk junks junky junta junto juror jury just jute jutes',
  'kale kappa kaput karat karma karts kayak kazoo kebab keel keels keen keens keep keeps kefir keg kegs kelp kelps ken kendo kens kept kerb kerbs kerf kerfs kern kerns ketch key keyed keys khaki khan khans kick kicks kid kidded kiddy kids kill kills kiln kilns kilo kilos kilt kilts kin kind kinds kine king kings kink kinks kinky kins kiosk kip kips kirk kirks kiss kist kists kit kite kited kiter kites kith kits kitty kiwi kiwis knack knave knead knee kneed kneel knees knell knelt knew knife knish knit knits knob knobs knock knoll knop knops knot knots know known knows knurl knurs koala koan koas koi kola kook kooks kooky krill krona krone kudos kudu kudus kudzu',
  'lab label labor labs lac lace laced lacer laces lacey lack lacks lacy lad lade laded laden lader lades ladle lads lady lag lager lags laid lain lair laird lairs lake laked laker lakes laky lama lamas lamb lambs lame lamed lamer lames lamp lamps lams lance land lands lane lanes lank lanky lap lapel lapis laps lapse larch lard lards lardy large largo lark larks larva lase lased laser lases lash lass lasso last lasts lat latch late lated laten later latex lath lathe laths lats latte laud lauds laugh lava lavas lave laved laver laves law lawn lawns laws lax laxer laxly lay layer layup laze lazed lazes lazy lea leach lead leads leady leaf leafs leafy leak leaks leaky lean leans leant leap leaps leapt learn leas lease leash least leave ledge leech leek leeks leer leers leery lees left lefts lefty leg legal leggy legit legs lei leis lemma lemon lemur lend lends lens lense lent lento leper less lest let lets letup levee level lever lewd lexis ley leys liar liars lib libel libra libs lice lich licks lid lido lids lie lied lien lier liers lies lieu life lifer lift lifts liger light like liked liken liker likes lilac lilt lilts lily lima limas limb limbo limbs limby lime limed limen limes limey limit limn limns limo limos limp limps limy linden line lined linen liner lines liney ling lingo lings link links linky lino linos lint lints linty liny lion lions lip lippy lips lira lire lisp lisps list lists lit lite liter lithe litho liths litre lits live lived liven liver lives livid load loads loaf loams loamy loan loans loath lob lobar lobby lobe lobed lobes lobo lobos lobs local loch lochs lock locks loco locos locum locus loden lodes lodge lofts lofty log logan loge loges loggy logic login logo logos logs loin loins loll lolls lolly lone long longe longs loo loofa loofs look looks loom looms loon loons loony loop loops loopy loose loos loot loots lop lope loped loper lopes lops lord lords lordy lore lorn lory lose loser loses loss lossy lost lot lots lotta lotto lotus lough loupe loups lour louse lousy lout louts love loved lover loves low lowed lower lowes lowly lows lox loxed loxes loyal luau luaus lube lubed lubes lucid luck lucks lucky lucre ludic lug luge luged luger luges lugs lull lulls lulu lulus lumen lump lumps lumpy luna lunas lune lunes lunge lungs lupin lupus lurch lure lured lurer lures lurid lurk lurks lush lust lusts lusty lute luted lutes luv luvs lux luxe lye lyes lying lymph lynch lyre lyres lyric lyse lysed lyses lysis lytic',
  'mac mace maced macer maces macho macro macs mad madam madly madman mag mage mages magic magma magna mags magus maid maids mail mails maim maims main mains maize major make maker makes mako makos male males mall malls malt malts malty mama mamas mamba mambo mamma mammy man mana maned manes manga mange mango mangy mania manic manly manna manor manos manse manta many map maple maps mar march mare mares marge mark marks marl marls marly marry marsh marts mash mashy mask masks mason mass massa masse massy mast masts mat match mate mated mater mates matey math maths matin mats matte matts matza matzo maul mauls mauve maven mavis maw maws max maxed maxes maxi maxis may maya maybe mayed mayor mays maze mazed mazer mazes mead meads meal meals mealy mean means meant meany meat meats meaty mecca medal media medic meed meeds meek meeks meet meets meg mega megs meld melds melee melon melt melts melty meme memes memo memos men mend mends menu menus meow meows mercy mere merer meres merge merit merle merls merry mesa mesas meshy meson messy met meta metal mete meted meter metes metre metro mew mewed mewl mewls mews meze mezes mica micas mice mick micks micro mid midi midis midst mids mien miens miff miffs miffy might mike miked mikes mild miler miles milk milks milky mill mills milo milos mils milt milts mime mimed mimeo mimer mimes mimic mimsy mina mince mincy mind minds mine mined miner mines mingy mini minis minx minks minny minor mint mints minty minus mire mired mires mirk mirks mirky miry mise miser mises miso miss missy mist mists misty mite miter mites mitre mitt mitts mix mixed mixer mixes mixup moa moan moans moas moat moats mob mobs mocha mock mocks mod modal mode model modes mods modus moil moils moire moist mojo mojos molar mold molds moldy mole moles molls molly mols molt molts momma mommy momo momos moms monad monde mondo money mongo monk monks mono monos monte month monty moo mooch mood moods moody mooed moola mools moon moons moony moor moors moory moos moose moot moots mop mope moped moper mopes mopey mopy mops moral moras moray more morel mores morn morns moron morph morse mort mosh moss mossy most mosts mot mote moted motel motes motet moth moths mothy motif motor mots motte mottos motts moue mould moult mound mount mourn mouse mousy mouth move moved mover moves movie mow mowed mower mown mows moxa moxie much muck mucks mucky mucus mud mudra muds muff muffs mufti mug muggy mugs mulch mulct mule muled mules muley mull mulls mum mummy mump mumps mums munch mung muni muons mural mure mured mures murk murks murky murre muse mused muser muses mush mushy music musk musks musky muso muss mussy must musts musty mute muted muter mutes muts mutt mutts muzak muzzy myna mynah mynas myope myrrh myth myths',
  'nab nabs nacho nacre nada nadir naff nag nags naif nail nails naira naive naked name named namer names nana nanas nance nanny nap napa nape napes nappa nappe nappy naps narc narco narcs nard nards nark narks nary nasal nasty natal natch natty naval nave navel naves navvy navy nay nays neap neaps near nears neat neats neb nebs neck necks need needs needy neem neep negus neigh nene neon neons nerd nerds nerdy nerve nervy ness nest nests net nets nett netts netty never nevi nevus new newel newer newie newly news newsy newt newts next nexus nib nibs nice nicer niche nick nicks nigh night nill nills nimble nimbi nimby nine nines ninja ninny ninon ninth nip nippy nips nisei nit niter nites nitre nitro nits nitty nix nixe nixes nixie nizam nob nobby noble nobly nobs nock nocks nod nodal noddy node nodes nods nodus noel noels nog nogs nohow noil noils noir noise noisy nolo nolls nom nome nomes nomad noms non nonce nones nonet nonny nook nooks nooky noon noons noose nopal nor norm norms north nose nosed noses nosey nosh nosy not nota notch note noted noter notes noun nouns nous nova novas novae now noway nows nth nub nubby nude nuder nudes nudge nudie nuff nuke nuked nukes null nulls numb numbs numen nun nunny nuns nurd nurds nurl nurls nurse nut nuts nutty nyala nylon nymph',
  'oaf oafs oak oaken oaks oaky oar oared oars oast oasts oat oaten oater oath oaths oats obese obey obeys obi obis obit obits oboe oboes obol obols occur ocean ocher ochre ochry ocker octal octan octet odd odder oddly odds ode odeon odes odic odium odor odors off offal offed offer offs oft often ogee ogees ogham ogive ogle ogled ogler ogles ogre ogres ohm ohmic ohms oho ohs oil oiled oiler oils oily oink oinks okapi okay okays okra okras old olden older oldie olds oldy olein oleo oleos oleum olio olios olive ollas ology omber ombre omega omen omens omit omits once oncer onion onlay only onset onto onus onyx ooh oohed oohs oomph ooze oozed oozes oozy opah opahs opal opals ope oped open opens opes opine oping opium ops opt opted optic opts opus oral orals orang orate orb orbed orbit orbs orca orcas orcs order ore oread ores organ orgic oribi oriel orle orlon orpin orris ort orts oryx orzo orzos osier other otic otiose otter otto ottos ouch ought our ours ousel oust ousts out outdo outed outer outgo outre outs ouzel ouzo ouzos ova oval ovals ovary ovate oven ovens over overt ovine ovoid ovule owe owed owes owl owlet owls own owned owner owns oxbow oxeye oxid oxide oxids oxime oxlip oyer oyez',
  'pac pace paced pacer paces pacey pack packs pacs pact pacts pad padre pads paean pagan page paged pager pages pah paid pail pails pain pains paint pair pairs paisa pal pale paled paler pales palet pall palls pally palm palms palmy palps palsy pals paly pampa pan panda pane paned panes pang pangs panic panne pans pansy pant panto pants panty pap papa papas papaw paper pappy paps par para parch pare pared paren parer pares park parks parky parle parol parry pars parse part parts party parve pas paseo pash pass pasta paste pasts pasty pat patch pate pated paten pater pates path paths patin patio patly pats patty paul pause pave paved paver paves paw pawed pawer pawky pawl pawls pawn pawns paws pax pay payed payee payer pays pea peace peach peak peaks peaky peal peals pean pear pearl pears peart peas pease peat peats peaty peavy pecan peck pecks pecky pedal pedro pee peed peek peeks peel peels peen peens peep peeps peer peers pees peeve peg pegs peke pelf pelt pelts pen penal pence pend pends penna penne penny pens pent peony pep peppy peps per perch pere peri peril peris perk perks perky perm perms perry pes peso pesos pest pests pesto pet petal peter petit pets petty pewee pewit phage phase phat phew phi phial phis phone phono phons phony photo phots phut phyla piano pica picas pice pick picks picky picot picul pics pie pied pier piers pies pig pigs pika pikas pike piked piker pikes pila pile piled piles pill pills pilot pima pimas pin pinch pine pined pines piney ping pings pink pinks pinky pinna pinny pinon pinot pins pinta pinto pints pinup piny pion pions pious pip pipe piped piper pipes pipet pipit pips pirn pirns pisco piste pita pitas pitch pith piths pithy piton pitta pits pity pix pixel pixes pixie pizza place plaid plain plait plan plane plank plans plant plash plasm plat plate plats platy play playa plays plaza plea plead pleas pleat pleb plebe plebs plena plie plied plier plies plink plod plods plonk plop plops plot plots plow plows ploy ploys plug plugs plum plumb plume plump plums plumy plunk plus plush ply pock pocks pocky pod podgy pods poem poems poet poets pogey pogy poi point poise pois poke poked poker pokes pokey poky pol polar pole poled poler poles polio polis polka poll polls polo polos pols poly polyp polys pom pome pomes pomp pomps pond ponds pone pones pong pongs pons pony pood poof poofs poofy pooh poohs pool pools poon poor poot pope popes poppa poppy pops pore pored pores porgy pork porks porky port ports pose posed poser poses posit posse post posts posy pot poted potoo pots potto potty pouch pouf poufs poult pound pour pours pout pouts pouty pow power pows pox poxed poxes pram prams prang prank prase prate prats prawn prays preen prep preps press prest prey preys price prick pride pried prier pries prig prigs prill prima prime primo primp prims prink print prion prior prise prism priss privy prize pro proa prob probe probs prod prods proem prof profs prog progs prole prom promo proms prone prong proof prop props pros prose prosy proud prove prow prowl prows proxy prude prune pryer pry prys psst pshaw psych pub pubic pubs puce puck pucks pud pudgy puds puff puffs puffy pug pugs puja pujas puke puked pukes pukka pule puled puler pules puli pulk pull pulls pulp pulps pulpy puls pulse puma pumas pump pumps pun puna punch pung pungs punk punks punky punny punto punts puny pup pupa pupae pupal pupas pupil puppy pups pure purer purge puri purl purls purr purrs purs purse pursy pus push puss put puts putti putto putts putty pye pyes pyre pyres pyx pyxes pyxis',
  'quad quads quaff quag quags quai quail quais quake quaky quale qualm quant quark quart quash quasi quate quay quays queen queer quell quern query quest queue quick quid quids quiet quiff quill quilt quin quins quint quip quips quipu quire quirk quirt quite quits quod quoin quoit quota quote quoth',
  'rabbi rabid race raced racer races rack racks racy rad radar radii radio radix radon rads raff raffs raft rafts rag raga ragas rage raged rages ragga raggy rags rah raid raids rail rails rain rains rainy raise raita raj raja rajah rajas rake raked raker rakes raki rale rales rally ralph ram rami ramie rammy ramp ramps rams ramus ran rance ranch rand rands randy ranee rang range rangy rani ranis rank ranks rant rants rap rape raped raper rapes rapid raps rapt rare rarer rase rased raser rases rash rasp rasps raspy rat ratal ratan ratch rate rated ratel rater rates rath rathe ratio rats ratty rave raved ravel raven raver raves ravin raw rawer rawly raws ray rayed rayon rays raze razed razee razer razes razor reach react read reads ready real realm reals ream reams reap reaps rear rears reave reb rebar rebel rebid rebs rebus rebut rebuy rec recap recce reck recks recon recto recur recut red redan redd redds rede reded redid redly redos redox redry reds redub redux reed reeds reedy reef reefs reefy reek reeks reeky reel reels reeve ref refed refer refit refix refly refry refs reft regal reges reif reign reins relax relay relet relic relit rem remap remit remix rems renal rend rends renew renig renin rent rents reoil rep repay repel reply repos repot repp repro reps reran rerun res resat resaw resay reset resew resit resod resow rest rests ret retch rete retie retro retry rets reuse rev revel rever revet revue revs rewax rewed rewet rewin rewon rex rexes rhea rheas rheum rhine rhino rhomb rhumb rhyme ria rial rials riant rias rib ribs rice riced ricer rices rich ricin rick ricks rid ride rider rides ridge ridgy rids rife riff riffs rifle rifs rift rifts rig right rigid rigor rigs rile riled riles rill rille rills rim rime rimed rimer rimes rims rimy rind rinds ring rings rink rinks rinse rioja riot riots rip ripe riped ripen riper ripes rips rise risen riser rises risk risks risky rite rites ritz ritzy rival rive rived riven river rives rivet riyal roach road roads roam roams roan roans roar roars roast rob robe robed robes robin roble robs robot rock rocks rocky rod rode rodeo rods roes roil roils role roles rolf roll rolls rom roman romeo romp romps roms roo rood roods roof roofs rook rooks rooky room rooms roomy roost root roots rooty rope roped roper ropes ropey ropy rosa rose rosed roses roset rosin rosti rot rota rotas rote rotes roti rotis roto rotos rots rouble roue roues rouge rough round roup roups rouse roust rout route routs roux rove roved roven rover roves row rowan rowdy rowed rowel rowen rower rows royal rub rube rubel rubes ruble rubs ruby ruche ruck rucks rudd ruddle rude ruder rued ruer rues ruff ruffe ruffs rug rugae rugby rugs ruin ruins rule ruled ruler rules ruly rum rumba rumen rummy rump rumps rums run rune runes rung rungs runic runny runs runt runts runty rupee rural ruse ruses rush rushy rusk rusks rust rusts rusty rut ruth ruths ruts rutty rye ryot ryots',
  'saber sable sabot sabra sabre sac sack sacks sacs sad sadly safe safer safes saga sagas sage saged sager sages saggy sago sagos sags sagy said sail sails sain saint sake saker sakes saki sakis salad sales sally salmi salon salp salps salsa salt salts salty salud salve salvo salvor samba sambo same samey samp sand sands sandy sane saned saner sanes sang sank sans sap sapid sapor sappy saps sarge sari saris sark sarks sarod sash sass sassy sat satay sate sated sates satin satyr sauce saucy sault sauna saury saute save saved saver saves savor savour savoy savvy saw sawed sawer sawn saws sax saxes say sayed sayer says scab scad scads scag scald scale scall scalp scaly scamp scams scan scans scant scape scar scare scarf scarp scars scary scat scats scene scent schmo schwa scion scold scone scoop scoot scope scops score scorn scots scour scout scow scowl scows scrag scram scrap scree screw scrim scrip scrod scrub scrum scry scud scuds scuff sculk scull sculp scum scums scup scurf scut scuts sea seal seam seams seamy sear sears seas seat seats sec seco secs sect sects sedan seder sedge sedgy sedum see seed seeds seedy seek seeks seel seem seems seen seep seeps seepy seer seers sees seg segue seine seis seize selah self selfs sell sells selva seme semi semis send sends senna senor sens sense sent sepal sepia sepoy sept septa septs sera serac serai serf serfs serge serif serin serow serum serve servo set seta sets sett setts seven sever sew sewed sewer sewn sews sex sexed sexes sext sexto sexts sexy shad shade shads shady shaft shag shags shah shahs shake shako shaky shale shall shalt shaly sham shame shams shank shape shard share shark sharp shat shave shaw shawl shawm shaws shay shays she shea sheaf shear shed sheds sheen sheep sheer sheet sheik shelf shell sheol sherd shh shied shiel shier shies shift shill shily shim shims shin shine shins shiny ship ships shire shirk shirr shirt shish shiva shive shiv shivs shlep shlub shmo shoal shoat shock shod shods shoe shoed shoer shoes shog shogi shoji shola shone shook shool shoon shoos shoot shop shops shore shorl shorn short shot shots shout shove show showed shown showy shoyu shred shrew shrub shrug shtik shtum shul shun shuns shunt shush shute shuts shwa shy shyer shyly sib sibs sic sice sices sick sicks side sided sides sidle siege sieve sifts sigh sight sigil sigma sign signs sika sike silk silks silky sill sills silly silo silos silt silts silva sim sima simp simps sims sin since sine sines sinew sing singe sings sink sinks sins sipe sipes sips sire sired siree sires sirup sis sisal siss sissy sit sitar sited sites situp situs six sixer sixes sixth sixty size sized sizer sizes sizy ska skald skate skats skean skeet skeg skegs skein skep skeps skew skews ski skid skids skied skier skies skiff skill skimp skims skink skins skint skip skips skirl skirr skirt skis skite skits skive skoal skosh skua skuas sky skyed skyey slab slabs slack slag slags slain slake slam slams slang slank slant slap slaps slash slate slats slaty slave slaw slaws slay slays sled sleds sleek sleep sleet slew slews slice slick slide slier slily slime slims slimy sling slink slip slipe slips slipt slit slits slob slobs sloe sloes slog slogs sloop slop slope slops slosh slot sloth slots slow slows slub slubs slue slued slues sluff slug slugs slum slump slums slung slunk slur slurp slurs slush sly slyer slyly smack small smalt smarm smart smash smaze smear smell smelt smew smews smile smirk smite smith smock smog smogs smoke smoky smolt smote smut smuts snafu snag snags snail snake snaky snap snaps snare snarf snark snarl snath snaw sneak sneap sneck sneer snell snib snick snide sniff snip snipe snips snit snits snob snobs snog snogs snood snook snoop snoot snore snort snot snots snout snow snows snowy snub snubs snuck snuff snug snugs soak soaks soap soaps soapy soar soars soave sob soba sober sobs soc sock socks socle sod soda sodas soddy sodic sods sofa sofas soft softs softy sog sogs soil soils soja soke sol sola solan solar sold sole soled soles solid solon solos solum solus solve soma somas some son sonar sone sones song songs sonic sonly sonny sons sook sooks soon soot sooth soots sooty soph sophs sops sora sorb sorbs sored sorer sores sorgo sorry sort sorta sorts sorus sot sots sou sough souk souks soul souls sound soup soups soupy sour sours souse south sow sowed sower sown sows soya soyas soys spa space spacy spade spae spail spake spale spall spam spams spang spank spans spar spare spark spars spas spasm spate spats spawn spay spays speak spear speck specs sped speed speer speil spell spelt spend spent spew spews spica spice spick spicy spied spiel spier spies spiff spike spiks spiky spill spilt spin spina spine spink spins spiny spire spirt spiry spit spite spits spitz spiv spivs splat splay split spode spoil spoke spoof spook spool spoon spoor spore sport spot spots spout sprag sprat spray spree sprig sprit sprue spud spuds spue spume spumy spun spunk spur spurn spurs spurt spy squab squad squat squaw squib squid stab stabs stack stade staff stag stage stags stagy staid stain stair stake stale stalk stall stamp stand stang stank staph star stare stark stars start stash state stats stave stay stays stead steak steal steam steed steel steep steer stein stela stele stem stems steno steps stere stern stets stew stews stick stied sties stiff stile still stilt sting stink stint stipe stirs stoa stoas stoat stob stobs stock stogy stoic stoke stole stoma stomp stone stony stood stook stool stoop stope stops store stork storm story stot stots stoup stour stout stove stow stows strap straw stray strep strew stria strip strop strum strut stub stubs stuck stud studs study stuff stull stum stump stums stun stung stunk stuns stunt stupa stupe sty stye styes style styli stymy suave sub subs such suck sucks sucre sud suds sue sued suer sues suet suets suety suing suint suit suite suits sulci sulfa sulk sulks sulky sully sum sumac sumo sumos sump sumps sums sun sung sunk sunna sunny suns supe super supes supra sups sura surah sural surd surds sure surer surf surfs surfy surge surgy surly sushi sutra swab swad swag swage swags swain swale swam swami swamp swamy swang swank swans swap swaps sward swarf swarm swart swash swath swats sway sways swear sweat swede sweep sweet swell swept swift swig swigs swill swim swims swine swing swink swipe swirl swish swiss swive swoon swoop swop swops sword swore sworn swot swots swung syce sylph sylva syn sync synch syncs syne syph syren syrup',
  'tab tabla table taboo tabor tabs tabu tacit tack tacks tacky taco tacos tact tacts tad tads tael taffy tag tags taiga tail tails taint take taken taker takes talc tale taler tales talk talks talky tall tally talon talus tam tame tamed tamer tames tamp tamps tams tan tang tango tangs tangy tank tanks tans tansy tap tapa tapas tape taped taper tapes tapir taps tar tardy tare tared tares targe tarns taro taros tarot tarp tarps tarry tart tarts tarty task tasks tat tate tater tates tats tatty tau taunt taupe taus taut tauts tax taxa taxed taxer taxes taxi taxis tea teach teak teaks teal teals team teams tear tears teary teas tease teat teats tech techs techy ted teddy teds teed teem teems teen teens teeny tees tell tells telly temp tempi tempo temps tempt ten tench tend tends tenet tenon tenor tens tense tenth tents tepee tepid term terms tern terns terra terre terry terse tesla test testa tests testy tetra text texts than thane thank that thaw thaws the thee theft their them theme then thens there therm these theta thew thews they thin thine thing think thins third this thole thong thorp thou three threw thrip throb throe throw thrum thud thuds thug thugs thumb thump thunk thy thyme thymy tiara tic tick ticks tics tidal tide tided tides tidy tie tied tier tiers ties tiff tiffs tig tiger tight tike tikes tilde tile tiled tiler tiles till tills tilt tilth tilts time timed timer times timid tin tine tined tines ting tinge tings tinny tins tint tints tiny tip tipi tipis tippy tips tipsy tire tired tires titan titer tithe title tizzy toad toads toady toast today toddy tods toe toed toes toff toffs toft tofu tofus tog toga togas togs toil toile toils toke toked token toker tokes toll tolls tolu tom tomb tombs tome tomes tommy toms ton tonal tondo tone toned toner tones toney tong tonga tongs tonic tonne tons tony too took tool tools toon toons toot tooth toots top tope toped toper topes topic topos tops toque torah torch torcs tore tores tori toros torr torso tort torte torts torus tory tosh toss tost tot total tote toted toter totes tots touch tough tour tours touse tout touts tow towed towel tower town towns towny tows toyon toys toyed trace track tract trad trade trail train trait tram tramp trams trans trap traps trash trawl tray trays tread treat treed trees trek treks trend tress trey treys triad trial tribe trice trick tried trier tries trike trill trim trims trine trio trios trip tripe trips trite trode troll tromp troop trope trot troth trots trout trove trow trows troy truce truck trued truer trues trug trull truly trump trunk truss trust truth try tryst tsar tsars tsk tub tuba tubas tubby tube tubed tuber tubes tubs tuck tucks tufa tuff tuffs tufts tufty tug tugs tule tules tulip tulle tum tummy tump tumps tums tun tuna tunas tune tuned tuner tunes tunic tunny tuns tup tuque turbo turf turfs turfy turk turks turn turns tush tusk tusks tut tutee tutor tuts tux tuxes twain twang tweak tweed tween tweet twerp twice twig twigs twill twin twine twink twins twirl twirp twist twit twits twixt two twofer twos tying tyke tykes type typed types typic typo typos tyred tyres tyro tyros tzar tzars',
  'udder ugh ugly uke ukes ulna ultra umbel umber umbo umbra umm ump umped umph umps unapt unarm unary unban unbar unbid unbox uncap uncle uncut under undid undo undock undue unfed unfit unfix ungag unhat unify union unit unite units unity unjam unlay unled unlet unlit unman unmix unpeg unpen unpin unrig unrip unsay unset unsew untie until unto unwed unwet unwit unwon unzip updo upend uplit upped upper upset urban urge urged urger urges uric urine urn urns usage use used user uses usher using usury utter uvula',
  'vac vacs vacua vacuo vague vail vails vain vale vales valet valid valor valse value valve vamp vamps vampy van vane vaned vanes vang vangs vans vapid vapor vase vases vast vasts vasty vat vats veal veals vealy veep veeps veer veers veg vegan veges veil veils vein veins veiny velar veldt velum venal vend vends venom vent vents venue venus verb verbs verde verge verse verso verst vert vertu verve vest vests vet vetch veto vetos vets vex vexed vexer vexes via vial vials viand vibe vibes vicar vice viced vices vid video vids vie vied vier vies view views vigil vigor vile viler villa vims vine vined vines vino vinos viny viola viols viper viral vireo virtu virus vis visa vised visas vise vises visit visor vista vitae vital viva vivas vivid vixen vizir vizor vlogs vocal voe voes vogue voice void voids voile volar vole voled voles volta volte volts vomer vomit vote voted voter votes vouch vow vowed vowel vower vows vox vroom vying',
  'wack wacks wacky wad wade waded wader wades wadi wads waft wafts wag wage waged wager wages wags wagon wahoo waif waifs wail wails wain wains waist wait waits waive wake waked waken waker wakes wale waled wales walk walks wall walls wally waltz wan wand wands wane waned wanes wanly wans want wants war ward wards ware wared wares warm warms warn warns warp warps wars wart warts warty wary was wash washy wasp wasps waspy wast waste wasts watch water wats watt watts wave waved waver waves wavey wavy wax waxed waxen waxer waxes wazoo weak weal weals wean weans wear wears weary weave web webs wed wedge wedgy weds wee weed weeds weedy week weeks ween weens weeny weep weeps weepy weft wefts weigh weird weir weirs weld welds well wells welsh welt welts wen wench wend wends went wept were wert west wests wet wetly wets wham whams wharf what wheat wheel whelk whelm whelp when where whet whets whew whey which whiff whig whigs while whim whine whins whiny whip whips whir whirl whirr whirs whish whisk whist whit white whits whiz whizz who whoa whole whom whoop whop whops whorl whort whose why whys wick wicks wide widen wider wides widow width wield wifes wig wiggy wight wigs wild wilds wile wiled wiles will wills willy wilt wilts wily wimp wimps wimpy win wince winch wind winds windy wine wined wines winey wing wings wingy wink winks wino winos wins wipe wiped wiper wipes wire wired wirer wires wiry wise wised wiser wises wish wisp wisps wispy wist wit witch wits wive wived wives wizen woad woe woeful woes wok woke woks wold wolds wolf wolfs woman wombs women won wonk wonks wonky wont wonts woo wood woods woody wooed wooer woof woofs wool wools wooly woops woos woosh woot word words wordy wore work works world worm worms wormy worn worry worse worst worth worts would wound wove woven wow wowed wows wrack wrang wrap wraps wrapt wrath wreak wreck wren wrens wrest wrick wrier wring wrist writ write writs wrong wrote wroth wrung wry wryer wryly wuss wussy',
  'xebec xenon xeric xerox xylem xylol',
  'yack yacks yak yaks yam yams yang yangs yank yanks yap yaps yard yards yare yarn yarns yaw yawed yawl yawls yawn yawns yawp yaws yay yays yeah yean year yearn years yeas yeast yegg yelk yell yells yelp yelps yen yens yep yer yes yet yeti yetis yew yews yikes yin yip yipes yips yob yobs yodel yods yoga yogas yogi yogic yogin yogis yoke yoked yokel yokes yolk yolks yolky yon yond yore york you young your yours youth yowl yowls yuan yuca yucca yuck yucks yucky yuk yuks yule yules yum yummy yup yuppy yurt yurts',
  'zags zany zap zapped zappy zaps zax zazen zeal zeals zebu zebus zed zeds zee zees zero zeros zest zests zesty zeta zetas zig zigs zill zilla zinc zincs zincy zine zines zing zings zingy zip zippy zips ziti zitis zits zizz zoic zona zonal zone zoned zoner zones zonk zonks zoo zoom zooms zoot zoos zori zyme',
];

const WORD_SET = new Set();
const ALL_WORDS = [];
const WORDS_BY_LENGTH = new Map();
const WORD_LETTER_COUNTS = new Map();

for (let len = MIN_WORD_LEN; len <= MAX_WORD_LEN; len++) {
  WORDS_BY_LENGTH.set(len, []);
}

function buildLetterCounts(word) {
  const counts = new Uint8Array(26);
  for (let i = 0; i < word.length; i++) {
    counts[word.charCodeAt(i) - 97]++;
  }
  return counts;
}

for (const line of RAW_LINES) {
  const tokens = line.split(' ');
  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    if (w.length < MIN_WORD_LEN || w.length > MAX_WORD_LEN) continue;
    if (!/^[a-z]+$/.test(w)) continue;
    if (WORD_SET.has(w)) continue;
    WORD_SET.add(w);
    ALL_WORDS.push(w);
    WORDS_BY_LENGTH.get(w.length).push(w);
    WORD_LETTER_COUNTS.set(w, buildLetterCounts(w));
  }
}

export const LEXICON_SIZE = ALL_WORDS.length;

export function normalizeWord(word) {
  return String(word ?? '').trim().toLowerCase();
}

export function isValidWord(word) {
  const w = normalizeWord(word);
  return WORD_SET.has(w);
}

export function getAllWords() {
  return ALL_WORDS;
}

export function getWordsByLength(length) {
  return WORDS_BY_LENGTH.get(length) ?? [];
}

export function scoreWordLetters(word) {
  const w = normalizeWord(word);
  let total = 0;
  for (let i = 0; i < w.length; i++) {
    total += LETTER_VALUES[w[i]] ?? 1;
  }
  return total;
}

export function countLetters(letters) {
  const counts = new Uint8Array(26);
  if (typeof letters === 'string') {
    const s = letters.toLowerCase();
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i) - 97;
      if (code >= 0 && code < 26) counts[code]++;
    }
  } else if (Array.isArray(letters)) {
    for (let i = 0; i < letters.length; i++) {
      const ch = String(letters[i] ?? '').toLowerCase();
      if (ch.length === 1) {
        const code = ch.charCodeAt(0) - 97;
        if (code >= 0 && code < 26) counts[code]++;
      }
    }
  }
  return counts;
}

export function canSpellFromCounts(wordCounts, poolCounts) {
  for (let i = 0; i < 26; i++) {
    if (wordCounts[i] > poolCounts[i]) return false;
  }
  return true;
}

export function findAllOffcutBinds(trayLetters, excludedWords = new Set()) {
  if (!trayLetters || trayLetters.length < MIN_WORD_LEN) return [];
  const poolCounts = countLetters(trayLetters);
  const maxLen = Math.min(MAX_WORD_LEN, trayLetters.length);
  const matches = [];
  for (let len = maxLen; len >= MIN_WORD_LEN; len--) {
    const bucket = WORDS_BY_LENGTH.get(len);
    for (let i = 0; i < bucket.length; i++) {
      const w = bucket[i];
      if (excludedWords.has(w)) continue;
      const wc = WORD_LETTER_COUNTS.get(w);
      if (canSpellFromCounts(wc, poolCounts)) {
        matches.push(w);
      }
    }
  }
  return matches;
}

function enumerateQuickAlignments(fromWord, toWord, caseCounts, maxEdits, maxShed, maxCase, maxWedges) {
  const m = fromWord.length;
  const n = toWord.length;
  if (Math.abs(m - n) > maxEdits) return null;
  if (n - m > maxWedges) return null;

  let best = null;
  const usedCounts = new Uint8Array(26);

  function search(i, j, edits, shed, used, wedges, shedList, usedList) {
    if (edits > maxEdits || shed > maxShed || used > maxCase || wedges > maxWedges) return;
    const remDiff = Math.abs((m - i) - (n - j));
    if (edits + remDiff > maxEdits) return;
    if (best && edits > best.edits) return;

    if (i === m && j === n) {
      if (edits === 0) return;
      if (
        !best ||
        edits < best.edits ||
        (edits === best.edits && shed < best.shed)
      ) {
        best = {
          edits,
          shed,
          used,
          wedges,
          shedLetters: shedList.slice(),
          usedLetters: usedList.slice(),
        };
      }
      return;
    }

    if (i < m && j < n && fromWord[i] === toWord[j]) {
      search(i + 1, j + 1, edits, shed, used, wedges, shedList, usedList);
      return;
    }

    if (i < m && j < n) {
      const ch = toWord.charCodeAt(j) - 97;
      if (!caseCounts || usedCounts[ch] < caseCounts[ch]) {
        usedCounts[ch]++;
        shedList.push(fromWord[i]);
        usedList.push(toWord[j]);
        search(i + 1, j + 1, edits + 1, shed + 1, used + 1, wedges, shedList, usedList);
        usedList.pop();
        shedList.pop();
        usedCounts[ch]--;
      }
    }

    if (i < m) {
      shedList.push(fromWord[i]);
      search(i + 1, j, edits + 1, shed + 1, used, wedges, shedList, usedList);
      shedList.pop();
    }

    if (j < n && wedges < maxWedges) {
      const ch = toWord.charCodeAt(j) - 97;
      if (!caseCounts || usedCounts[ch] < caseCounts[ch]) {
        usedCounts[ch]++;
        usedList.push(toWord[j]);
        search(i, j + 1, edits + 1, shed, used + 1, wedges + 1, shedList, usedList);
        usedList.pop();
        usedCounts[ch]--;
      }
    }
  }

  search(0, 0, 0, 0, 0, 0, [], []);
  return best;
}

export function findValidMorphMoves(
  currentWord,
  caseLetters,
  usedWords = new Set(),
  maxTrayRoom = MAX_SHED,
) {
  const from = normalizeWord(currentWord);
  if (!from) return [];
  const caseCounts = caseLetters ? countLetters(caseLetters) : null;
  const effectiveMaxShed = Math.min(MAX_SHED, Math.max(0, maxTrayRoom));
  const minTargetLen = Math.max(MIN_WORD_LEN, from.length - Math.min(MAX_EDITS, effectiveMaxShed));
  const maxTargetLen = Math.min(MAX_WORD_LEN, from.length + MAX_WEDGES);

  const moves = [];
  for (let len = minTargetLen; len <= maxTargetLen; len++) {
    const bucket = WORDS_BY_LENGTH.get(len);
    for (let i = 0; i < bucket.length; i++) {
      const candidate = bucket[i];
      if (candidate === from || usedWords.has(candidate)) continue;
      const match = enumerateQuickAlignments(
        from,
        candidate,
        caseCounts,
        MAX_EDITS,
        effectiveMaxShed,
        MAX_CASE_USED,
        MAX_WEDGES,
      );
      if (match) {
        moves.push({
          word: candidate,
          edits: match.edits,
          shedLetters: match.shedLetters,
          usedLetters: match.usedLetters,
          wedges: match.wedges,
          inkValue: scoreWordLetters(candidate),
        });
      }
    }
  }
  return moves;
}
