window.VocabularyIllustrations = (() => {
    const scenes = new Map();
    const groups = [
        `menu = 📋 🍽️; bill = 🍽️ 🧾; waiter = 🧑‍🍳 🍽️;
        side dish = 🍗 ➕ 🥔; breakfast = 🌅 🍳; dinner = 🌙 🍽️;
        order = 📝 🍽️; reservation = 📅 🍽️; allergy = 🥜 ⚠️;
        ingredient = 🥕 ➕ 🧅; starter = 🥗 → 🍽️; tip = 🧾 ➕ 🪙;
        seasoning = 🧂 🌿; diet or eating = 🥗 🍽️; shelf life = 🥫 📅;
        food intolerance = 🥛 ⚠️; fermentation = 🫙 🫧;
        nutritional value = 🍎 📊; sensory properties = 👁️ 👃 👅;
        gastronomic experience = 🍽️ ⭐; raw ingredient = 🥕 🥔;
        sustainable eating = 🥗 🌍`,
        `window = 🪟; plate = 🍽️; mug = ☕; spoon = 🥄;
        vacuum cleaner = 🧹 💨; shelf = 📚 🪵; towel = 🛁 🧺;
        dishwasher = 🍽️ 💦; cleaning = 🧽 🧹; bed sheet = 🛏️ 🧺;
        electrical socket = 🔌; appliance = 🔌 ⚙️; laundry detergent = 🧴 🫧;
        rubbish bin = 🗑️; tap = 🚰; maintenance = 🔧 ⚙️;
        energy efficiency = 💡 🔋; descaling = 🚰 🧽;
        waste sorting = 🗑️ ♻️; energy management = ⚡ 📊;
        operating costs = ⚙️ 💰; service life = ⚙️ ⏳;
        sustainable household = 🏠 🌱`,
        `work = 💼; office = 🏢; colleague (male) = 👨‍💼 🤝;
        boss (male) = 👨‍💼 📋; computer = 💻; profession = 🧑‍🍳 👩‍🔬 👨‍🔧;
        employment = 🤝 💼; job interview = 🧑 💬 👨‍💼;
        salary = 💼 → 💵; holiday leave = 💼 ⏸️ 🏖️;
        employment contract = 💼 📝; working hours = 💼 🕘 🕔;
        CV = 🧑 📄; experience = 🛠️ ⭐; employer = 🏢 🤝;
        notice of termination = 💼 📄 ✖️; responsibility = 🧑 🛡️;
        working hours arrangement = 💼 📅; job duties = 💼 ☑️;
        reward or remuneration = 🏅 💵; recruitment process = 🧑 📋 ✅;
        employment relationship = 🏢 ↔️ 🧑;
        professional development = 💼 📈;
        probationary period = 💼 ⏳ ✅;
        collective bargaining = 👥 💬 🏢;
        workload = 💼 📚; non-compete clause = 📝 🚫 🏢;
        organizational structure = 🏢 ⬇️ 👥`,
        `trip = 🎒 🗺️; game = 🎲; garden = 🌷 🌱;
        performance = 🎭 👏; exhibition = 🖼️ 👀; collection = 🪙 🪙 🪙;
        leisure activity = 🎨 🎲; volunteering = 🙋 🤝;
        creativity = 💡 🎨; recreation = 🌳 🧘;
        amateur theatre = 👥 🎭; collecting = 🔍 🪙;
        artistic work = 🎨 🖼️; relaxing activity = 🧘 🌿;
        amateur ensemble = 👥 🎻; cultural opportunities = 🎭 🎼 🖼️;
        creative expression = 💭 → 🎨; leisure facilities = 🏊 🎭 🏟️`,
        `hotel = 🏨; room = 🚪 🛏️; passport = 🛂; suitcase = 🧳;
        key = 🔑; map = 🗺️; reception = 🛎️; accommodation = 🛏️ 🏠;
        plane ticket = 🎫 ✈️; luggage item = 🧳 🎒;
        breakfast included = 🛏️ ➕ 🍳; guide = 🧑 🗺️;
        arrival = 🛬; departure = 🛫; travel insurance = ✈️ 🛡️;
        cancellation conditions = 📅 ✖️ 📋;
        accommodation establishment = 🏨 🛏️;
        tourist tax = 🧳 🪙; transfer = 🚆 → 🚌;
        travel document = 🛂 ✈️; unforeseen expenses = ⚠️ 💸;
        payment conditions = 💳 📋; alternative accommodation = 🏨 → 🏠;
        tourism industry = ✈️ 🏨 🌍;
        complaints policy = 💬 ⚠️ 📋; insurance payout = 🛡️ → 💵;
        step-free access = ♿ 🚪`,
        `doctor = 🧑‍⚕️; medicine = 💊; head = 🧑; hand = ✋;
        hospital = 🏥; pharmacy = ⚕️ 💊; fever = 🤒 🌡️; cough = 😷 💨;
        pain = 🤕 ⚡; prescription = 🧑‍⚕️ 📝 💊;
        appointment booking = 📞 📅; health insurance = ⚕️ 🛡️;
        examination = 🧑‍⚕️ 🩺; symptom = 🤒 🔍; treatment = 🩺 💊;
        vaccination = 💉 🛡️; chronic illness = 🤒 📅 📅;
        side effect = 💊 ⚠️; preventive check-up = 🩺 ✅;
        medical records = ⚕️ 📂; rehabilitation = 🩼 → 🚶;
        diagnosis = 🩺 🔍 📋; state of health = 🩺 📊;
        specialist examination = 👁️ 🧑‍⚕️;
        informed consent = 📖 ✍️ ✅; healthcare = ⚕️ 🤲;
        contraindication = 💊 🚫; long-term prognosis = 🩺 📈 ⏳`,
        `shop = 🏪; price = 🏷️; money = 💵 🪙; card = 💳; bag = 🛍️;
        shoes = 👟; discount = 🏷️ ⬇️; receipt = 🧾; checkout = 🛒 💳;
        size = 📏 👕; fitting room = 🚪 👗; sales assistant (female) = 👩 🛍️;
        goods = 📦 🛒; return = 📦 ↩️; delivery = 🚚 📦;
        complaint about goods = 📦 ⚠️ 💬; warranty = 📦 🛡️;
        payment method = 💳 🪙; availability = 📦 ✅;
        withdrawal from a contract = 📝 ↩️;
        purchase price = 🛒 🏷️; consumer = 🧑 🛒;
        manufacturing defect = 🏭 📦 ⚠️;
        misleading advertising = 📢 🎭;
        out-of-court dispute resolution = 💬 🤝 ⚖️;
        liability for defects = ⚖️ 📦 ⚠️;
        price transparency = 🏷️ 🔍`,
        `office or authority = 🏛️; first name = 🪪 ①; surname = 🪪 ②;
        address = 🏠 📍; form = 📋; document or ID = 🪪 📄;
        signature = ✍️; application = 📝 📥; appointment = 📅 🕘;
        residence = 🏠 📍 🪪; fee = 🪙 🧾;
        confirmation certificate = 📄 ✅; validity = 📄 📅 ✅;
        official = 🧑‍💼 🏛️; attachment = 📄 📎;
        administrative proceedings = 📝 → 🏛️ → 📄;
        decision = ⚖️ ✅; appeal = 📄 ↩️ ⚖️;
        certified copy = 📄 📄 ✅; deadline = 📅 ⏰;
        power of attorney = 🧑 ✍️ 🧑;
        competent authority = 🏛️ ✅; administrative fee = 🏛️ 🪙;
        legal force = ⚖️ 📄 ✅; reasoning = 💭 ➡️ 📋;
        legal remedy = ⚖️ 🛠️; public administration = 🏛️ 👥`,
        `school = 🏫; teacher (male) = 👨‍🏫; student (male) = 👨‍🎓;
        notebook = 📓; pencil = ✏️; lesson = 👨‍🏫 🕘;
        exam = 📝 ⏱️; assignment = 📋 ✏️; classroom or class = 🏫 👥;
        school subject = 🧮 📚; university = 🎓 🏛️; library = 📚 📚;
        education = 📚 🎓; school report = 📄 🏅;
        instruction = 👨‍🏫 → 🧑‍🎓; field of study = 🎓 🔬 🎨;
        admissions process = 📝 → 🎓; scholarship = 🎓 💵;
        professional qualification = 🛠️ 📜;
        lifelong learning = 🧒 📚 🧓; study plan = 📅 📚;
        final thesis = 🎓 📖; assessment = 📝 ✅;
        academic community = 👨‍🎓 🤝 👩‍🏫;
        accreditation = 🏫 📜 ✅; research methodology = 🔍 🧪 📋;
        equal access to education = 👥 🟰 🎓`,
        `sun = ☀️; rain = 🌧️; snow = ❄️; wind = 🌬️;
        warmth = 🌡️ ☀️; cold = 🌡️ 🧊; cloud = ☁️; storm = ⛈️;
        temperature = 🌡️; forecast = 📅 🌤️; fog = 🌫️;
        frost = 🧊 🌿; rain shower = 🌦️; warming = 🌡️ ↗️;
        cooling = 🌡️ ↘️; humidity = 💧 📊; precipitation = 🌧️ ❄️;
        black ice = 🛣️ 🧊 ⚠️; gusty wind = 🌬️ 💨;
        cloud cover = ☁️ ☁️ ☁️; low-pressure system = ⬇️ 🌀;
        heatwave = ☀️ 🌡️ ☀️; weather warning = ⚠️ ⛈️;
        long-term average = 📅 📊; atmospheric pressure = 🌬️ ⬇️ 🌍;
        temperature inversion = 🏔️ 🌡️ ↕️;
        precipitation total = 🌧️ 📏; extreme weather event = 🌪️ ⚠️`,
        `person = 🧑; people = 👥; town or city = 🏙️; country = 🌍 🗺️;
        neighbour (male) = 🏠 👨 🏠; news = 📰;
        society = 👥 🌍; citizen = 🧑 🪪; election = 🗳️;
        government = 🏛️ 👥; law = ⚖️ 📕; right = 🧑 ⚖️;
        municipality = 🏘️ 🏛️; local council = 🏘️ 👥;
        public = 👥 📢; equality = 👥 🟰;
        political party = 👥 🗳️; civil society = 👥 🤝 🏘️;
        public debate = 👥 💬; social cohesion = 👥 🔗;
        legislation = 🏛️ 📜; public policy = 👥 📋;
        representation = 👥 → 🧑;
        civic engagement = 🙋 🏘️; separation of powers = 🏛️ ⚖️ 📜;
        political participation = 🙋 🗳️;
        institutional trust = 🏛️ 🤝; social inequality = 👥 ≠`,
        `family = 👨‍👩‍👧‍👦; mother = 👩 👶; father = 👨 👶;
        sister = 👧 ↔️ 🧒; brother = 👦 ↔️ 🧒; child = 🧒;
        wife = 👩 💍; parents = 👩 👨 👶; grandmother = 👵; grandfather = 👴;
        female friend = 👩 🤝 👩; wedding = 💍 💐;
        partner = 🧑 ❤️ 🧑; sibling = 🧒 ↔️ 🧒;
        relative (male) = 👨 🌳; relationship = 🧑 🔗 🧑;
        divorce = 💍 ✂️; household = 🏠 👥; trust = 🤝 🔒;
        intergenerational relationship = 🧒 ↔️ 🧓;
        upbringing = 🧑 → 🧒; mutual support = 🤝 ↔️ 🤝;
        childcare = 🧑 🍼 👶; family support system = 👨‍👩‍👧‍👦 🛡️;
        partnership or cohabitation = 🧑 ❤️ 🏠;
        parental responsibility = 👪 🛡️;
        alternative family care = 👶 → 🏠;
        intergenerational solidarity = 🧒 🤝 🧓;
        kinship = 🌳 👪`,
        `morning = 🌅; evening = 🌆; to get up = 🛏️ → 🧍;
        to have breakfast = 🌅 🍳 ☕; lunch = ☀️ 🍽️; shower = 🚿;
        to exercise = 🏋️; to fall asleep = 🧑 → 😴;
        household chores = 🏠 🧹 🧺; break = ⏸️ ☕;
        daily routine = 🌅 🔁 🌙; commuting = 🏠 ↔️ 🏢;
        work obligation = 💼 ☑️; regularity = 📅 🔁;
        schedule = 🕘 📋 🕔; personal hygiene = 🪥 🧼;
        balance = ⚖️; time requirements = 📋 ⏱️;
        sleep schedule = 📅 😴; time planning = 🕘 📝;
        work and personal life = 💼 ⚖️ 🏠;
        time demands = ⏱️ 📚; sleep deprivation = 😴 🚫;
        sustainable lifestyle = 🚲 🥗 🌱`,
        `hour = 🕐 60′; minute = ⏱️ 60″; day = 🌅 ☀️ 🌙;
        week = 📅 7; today = 📅 ●; tomorrow = 📅 →;
        month = 📅 1–31; year = 📅 12; Monday = 📅 ①;
        weekend = 📅 ⑥ ⑦; date = 📅 ✏️; midnight = 🌙 🕛;
        quarter of a year = 📅 3/12; deadline or date = 📅 🎯;
        interval = ⏱️ ↔️ ⏱️; anniversary = 📅 🎉;
        time zone = 🌍 🕘 🕛; time limit = ⏳ 🛑;
        calendar year = 📅 1–12; time interval = 🕘 ↔️ 🕙;
        chronological sequence = ① → ② → ③;
        advance notice = 📣 → 📅; time period = 📅 ↔️ 📅;
        interim deadline = 🏁 ⏱️ 🏁; chronology = 📅 ➡️ 📅;
        temporal connection = 🕘 🔗 🕙;
        long-term horizon = 📅 🔭; time lag = 🕘 ⏳ 🕙`,
        `car = 🚗; stop = 🚏; station = 🚉; to the left = ⬅️;
        to the right = ➡️; ticket = 🎫; tram = 🚋; timetable = 🚆 📋;
        intersection = 🛣️ ✚; pavement = 🚶 🛣️;
        delay = 🕘 → 🕙; platform = 🚆 🚶; return ticket = 🎫 ↔️;
        transport connection = 🚌 ↔️ 🚆; detour = 🚧 ↪️;
        traffic jam = 🚗 🚙 🚗; service suspension = 🚆 🚫;
        right of way = 🚗 🔻; transport infrastructure = 🛤️ 🛣️;
        traffic lane = ⬆️ ┊ ⬆️; conditions of carriage = 🎫 📋;
        public transport = 🚌 🚋; transport accessibility = 🏠 🚏;
        integrated transport system = 🎫 🚌 🚆;
        sustainable mobility = 🚲 🌱; road safety = 🛣️ 🛡️`,
        `house = 🏠; flat = 🏢 🚪; kitchen = 🍳 🥘;
        bathroom = 🛁 🚿; rent = 🏠 💵; moving house = 📦 🚚 🏠;
        balcony = 🏢 🌷; floor = 🏢 ②; lift = 🛗;
        rental = 🔑 ↔️ 💵; security deposit = 🏠 🔒 💰;
        landlord = 🧑 🏠 🔑; tenant = 🧑 🔑 🏠;
        rental agreement = 🏠 📝; settlement of charges = 🧾 🧮;
        direct debit for utilities = 🏦 → 💡;
        renovation = 🏠 🔨; housing cooperative = 👥 🤝 🏠;
        notice period = 📝 ⏳; owners association = 🏠 👥;
        utilities or energy = 💡 🔥 🚰; handover report = 🔑 📋;
        ownership right = 🏠 ⚖️; housing policy = 🏠 📜;
        housing affordability = 🏠 ⚖️ 💰`,
        `sea = 🌊; field = 🌾; animal = 🐾; waste = 🗑️;
        nature = 🌳 🌼; environment = 🌍 🌱;
        recycling = ♻️; pollution = 🏭 🌫️;
        nature conservation = 🌳 🛡️; renewable energy = ☀️ 🌬️ ⚡;
        drought = ☀️ 🏜️; flood = 🌊 🏠;
        sorted waste = 🗑️ 🗑️ ♻️; biodiversity = 🌳 🐝 🐟;
        sustainability = 🌱 ♻️; emissions = 🏭 💨;
        climate change = 🌍 🌡️; ecosystem = 🌳 ↔️ 🐝;
        carbon footprint = 👣 CO₂; circular economy = 📦 ♻️ 📦;
        biodiversity conservation = 🐝 🌳 🛡️`
    ];
    for (const group of groups) {
        for (const item of group.split(';')) {
            const [meaning, scene, extra] = item.trim().split(' = ');
            if (!meaning || !scene || extra) throw new Error(`Invalid illustration: ${item}`);
            if (scenes.has(meaning)) throw new Error(`Duplicate illustration: ${meaning}`);
            scenes.set(meaning, scene);
        }
    }

    const numbers = {
        'zero': '0', 'one (masculine)': '1', 'one (feminine)': '1',
        'one (neuter)': '1', 'two (masculine)': '2', 'two (feminine or neuter)': '2',
        'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7',
        'eight': '8', 'nine': '9', 'ten': '10', 'eleven': '11', 'twelve': '12',
        'thirteen': '13', 'fourteen': '14', 'fifteen': '15', 'sixteen': '16',
        'seventeen': '17', 'eighteen': '18', 'nineteen': '19', 'twenty': '20',
        'thirty': '30', 'forty': '40', 'fifty': '50', 'sixty': '60',
        'seventy': '70', 'eighty': '80', 'ninety': '90', 'one hundred': '100',
        'one thousand': '1 000', 'one million': '1 000 000', 'one billion': '1 000 000 000',
        'first': '❶ ② ③', 'second': '① ❷ ③', 'third': '① ② ❸', 'fourth': '① ② ③ ❹',
        'half': '½', 'one third': '⅓', 'one quarter': '¼',
        'twice the amount': '● ● → ● ● ● ●', 'percent': '25 / 100 = 25%',
        'average': '(2 + 4 + 6) / 3 = 4', 'fraction': '3 / 4',
        'decimal number': '0.75', 'ratio': '2 : 3', 'proportion': '25 / 100',
        'multiple': '3, 6, 9, 12…', 'rounding': '3.7 → 4',
        'median': '1, 2, ③, 4, 9', 'variance': 'σ² = Σ(x − μ)² / N',
        'standard deviation': 'σ = √(Σ(x − μ)² / N)',
        'probability': '🎲 P(6) = 1/6'
    };

    const questionScenes = {
        'kdy': '📅 ❓', 'kdo': '🧑 ❓', 'kde': '📍 ❓', 'proc': '🌧️ → ☂️',
        'v-kolik': '🕖 ❓', 'kolik': '● ● ● ❓', 'ktery': '① ② ③ ❓',
        'jaky': '🔴 🔵 🟡 ❓', 'co': '📦 ❓', 'odkud': '📍 → 🧑',
        'odkdy': '📅 ▶️', 'dokdy': '📅 ⏹️', 'jak-casto': '📅 🔁 ❓',
        'jak': '🛠️ ❓', 'kam': '🧑 → 📍', 'jak-dlouho': '⏱️ ↔️ ❓',
        'ci': '🎒 ↔️ 🧑', 'bez-koho': '🧑 ➖ 🧑', 'pro-koho': '🎁 → 🧑',
        'ke-komu': '🚶 → 🧑', 'o-kom': '💬 🧑', 's-kym': '🧑 ➕ 🧑',
        'bez-ceho': '🍵 ➖ 💧', 'pro-co': '🚶 → 🥛', 'k-cemu': '✂️ → 📄',
        'o-cem': '💬 📖', 'cim': '✏️ → 📝', 'kolikrat': '🔁 ① ② ③',
        's-cim': '🍵 ➕ 🍋', 'za-jak-dlouho': '⏳ → 🚌',
        'na-koho': '⏳ 🧑', 'na-co': '⏳ 🚌',
        'pred-kym': '🧑 🛡️ 🧑', 'pred-cim': '🧑 ☂️ 🌧️',
        'kvuli-komu': '🧑 → 🚶', 'kvuli-cemu': '🤒 → 🛏️',
        'od-koho': '🧑 → ✉️', 'od-ceho': '🔑 ↔️ 🏠',
        'v-kom': '🧑 ⭐', 'v-cem': '📚 ➡️ 🛍️',
        'podle-koho': '🧑 → 🖼️', 'podle-ceho': '📖 → 🍲',
        'vuci-komu': '🧑 ↔️ 👪', 'vuci-cemu': '🧱 🛡️ 💧',
        'navzdory-cemu': '🌧️ 🚶 ➡️', 'diky-komu': '🧑 🤝 ✅',
        'diky-cemu': '🗺️ → 📍', 'v-ramci-ceho': '🗓️ 🗂️',
        'na-zaklade-ceho': '📚 → ✅', 'za-jakych-podminek': '📋 ✅ → ✍️',
        'jakym-zpusobem': '💳 → ✅', 'z-jakeho-duvodu': '🔧 → 🔒',
        'vzhledem-k-cemu': '🌧️ → 📅', 's-ohledem-na-co': '🧒 → 📋',
        'na-ukor-ceho': '💼 ↗️ 😴 ↘️', 'v-dusledku-ceho': '🌊 → 🚧',
        'za-jakym-ucelem': '🚶 → 👪', 'za-jakych-okolnosti': '📋 ❓ → 🔁',
        'v-jake-mire': '◔ ◑ ◕', 'nakolik': '0% ↔️ 100%',
        'v-porovnani-s-cim': '🚗 ↔️ 🚙', 'na-rozdil-od-ceho': '🐢 ≠ 🐇',
        'z-jakeho-hlediska': '👁️ ↗️ 📦', 'v-jakem-smyslu': '💬 🔍',
        'do-jake-miry': '0% 📊 100%', 'za-jakych-predpokladu': '📋 → 🧮',
        'na-jakem-zaklade': '🔍 📄 → ⚖️', 'z-jake-priciny': '⚙️ ⚠️ → ⏳',
        'v-jake-souvislosti': '📄 🔗 📄', 'do-ceho': '💧 → 🥛',
        'nad-cim': '📚 🪑', 'pod-cim': '🪑 📚'
    };

    const escape = value => String(value).replace(/[&<>"']/g, character =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);

    function titleLines(title) {
        const lines = [''];
        for (const word of title.split(' ')) {
            const last = lines.length - 1;
            if (lines[last] && `${lines[last]} ${word}`.length > 32) lines.push(word);
            else lines[last] += `${lines[last] ? ' ' : ''}${word}`;
        }
        return lines.map((line, index) =>
            `<text x="300" y="${264 + index * 29}" font-size="24" fill="#e2e8f0">${escape(line)}</text>`).join('');
    }

    function svg(title, scene, numeric = false, vertical = false, caption = true, sceneScale = 1) {
        const tokens = scene.split(' ');
        const graphic = vertical
            ? tokens.map((token, index) =>
                `<text x="300" y="${119 + index * 73}" font-size="61" fill="#fbbf24">${escape(token)}</text>`).join('')
            : numeric
            ? `<text x="300" y="158" font-size="${scene.length > 18 ? 31 : 48}" fill="#fbbf24">${escape(scene)}</text>`
            : tokens.map((token, index) => {
                const x = 300 + (index - (tokens.length - 1) / 2) * Math.min(110, 480 / tokens.length);
                return `<text x="${x}" y="161" font-size="${tokens.length > 4 ? 55 : 76}" fill="#fbbf24">${escape(token)}</text>`;
            }).join('');
        const illustratedScene = sceneScale === 1
            ? graphic
            : `<g transform="translate(300 180) scale(${sceneScale}) translate(-300 -180)">${graphic}</g>`;
        const source = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360" role="img">
            <title>${escape(title)}</title>
            <rect width="600" height="360" rx="20" fill="#0f172a"/>
            <rect x="22" y="22" width="556" height="316" rx="16" fill="#1e293b" stroke="#475569"/>
            <g text-anchor="middle" font-family="Segoe UI,Arial,sans-serif">
                ${caption ? '<text x="300" y="62" font-size="13" letter-spacing="3" fill="#94a3b8">CONCEPT ILLUSTRATION</text>' : ''}
                <g font-family="Segoe UI Emoji,Segoe UI Symbol,Arial,sans-serif">${illustratedScene}</g>
                ${caption ? `<path d="M170 212H430" stroke="#475569" stroke-width="2"/>
                ${titleLines(title)}` : ''}
            </g>
        </svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
    }

    function thematic(word) {
        const number = numbers[word.english];
        let scene = scenes.get(word.english);
        if (word.czech === 'přeháňka') scene = scenes.get('rain shower');
        if (!number && !scene) throw new Error(`Missing word-specific illustration: ${word.czech} | ${word.english}`);
        return svg(word.english, number || scene, Boolean(number));
    }

    function question(word) {
        const scene = questionScenes[word.id];
        if (!scene) throw new Error(`Missing question-word illustration: ${word.id}`);
        return svg(word.english, scene, false, ['nad-cim', 'pod-cim'].includes(word.id), false, 1.3);
    }

    return { thematic, question };
})();
