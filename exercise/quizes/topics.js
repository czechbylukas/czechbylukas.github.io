// Add planned topics with status "wip"; use status "review" and a URL for a published quiz.
// Reviewable quiz pages set window.REVIEW_APPROVALS inline and call initDatabaseReview() (see lessons/B1/Grammar/shared/review.js).
window.QUIZ_TOPICS = [
    { id: 'past_tense', title: 'Past Tense', status: 'review', url: '/exercise/quizes/past_tense/Minuly_cas.html' },
    { id: 'animals', title: 'Animals', status: 'review', url: '/exercise/quizes/animals/animals.html' },
    { id: 'questions', title: 'Question Words', status: 'review', url: '/exercise/quizes/questions/questions.html' },
    { id: 'numbers', title: 'Numbers', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=numbers' },
    { id: 'colours', title: 'Colours', status: 'review', url: '/exercise/quizes/colours/colours.html' },
    { id: 'present_tense', title: 'Present Tense Verbs', status: 'review', url: '/exercise/quizes/present_tense/present_tense.html' },
    { id: 'future_tense', title: 'Future Tense Verbs', status: 'review', url: '/exercise/quizes/future_tense/future_tense.html' },
    { id: 'food_restaurant', title: 'Food & Restaurants', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=food_restaurant' },
    { id: 'household', title: 'Household', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=household' },
    { id: 'work', title: 'Work', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=work' },
    { id: 'hobbies', title: 'Hobbies & Free Time', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=hobbies' },
    { id: 'travel_hotel', title: 'Travel & Hotels', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=travel_hotel' },
    { id: 'health', title: 'Health', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=health' },
    { id: 'shopping', title: 'Shopping', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=shopping' },
    { id: 'authorities', title: 'Offices & Authorities (Úřady)', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=authorities' },
    { id: 'education', title: 'Education (Vzdělání)', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=education' },
    { id: 'weather', title: 'Weather (Počasí)', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=weather' },
    { id: 'society_politics', title: 'Society & Politics', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=society_politics' },
    { id: 'family', title: 'Family & Relationships', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=family' },
    { id: 'daily_routine', title: 'Daily Routine', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=daily_routine' },
    { id: 'time_dates', title: 'Time & Dates', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=time_dates' },
    { id: 'transport', title: 'Transport & Directions', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=transport' },
    { id: 'housing', title: 'Housing', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=housing' },
    { id: 'nature', title: 'Nature & Environment', status: 'review', url: '/exercise/quizes/thematic/quiz.html?topic=nature' }
];

window.QUIZ_TOPICS.forEach(topic => {
    if (topic.url && topic.url.startsWith('/exercise/quizes/thematic/quiz.html?')) {
        topic.scanUrl = topic.url.replace('/thematic/quiz.html?', '/thematic/review.html?');
    }
});
