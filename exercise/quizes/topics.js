// Add planned topics with status "wip"; use status "review" and a URL for a published quiz.
// Reviewable quiz pages set window.REVIEW_APPROVALS inline and call initDatabaseReview() (see lessons/B1/Grammar/shared/review.js).
window.QUIZ_TOPICS = [
    { id: 'past_tense', title: 'Past Tense', status: 'review', url: '/exercise/quizes/past_tense/Minuly_cas.html' },
    { id: 'animals', title: 'Animals', status: 'review', url: '/exercise/quizes/animals/animals.html' },
    { id: 'questions', title: 'Question Words', status: 'review', url: '/exercise/quizes/questions/questions.html' },
    { id: 'numbers', title: 'Numbers', status: 'wip' },
    { id: 'colours', title: 'Colours', status: 'review', url: '/exercise/quizes/colours/colours.html' },
    { id: 'present_tense', title: 'Present Tense Verbs', status: 'review', url: '/exercise/quizes/present_tense/present_tense.html' },
    { id: 'future_tense', title: 'Future Tense Verbs', status: 'review', url: '/exercise/quizes/future_tense/future_tense.html' },
    { id: 'food_restaurant', title: 'Food & Restaurants', status: 'wip' },
    { id: 'household', title: 'Household', status: 'wip' },
    { id: 'work', title: 'Work', status: 'wip' },
    { id: 'hobbies', title: 'Hobbies & Free Time', status: 'wip' },
    { id: 'travel_hotel', title: 'Travel & Hotels', status: 'wip' },
    { id: 'health', title: 'Health', status: 'wip' },
    { id: 'shopping', title: 'Shopping', status: 'wip' },
    { id: 'authorities', title: 'Offices & Authorities (Úřady)', status: 'wip' },
    { id: 'education', title: 'Education (Vzdělání)', status: 'wip' },
    { id: 'weather', title: 'Weather (Počasí)', status: 'wip' },
    { id: 'society_politics', title: 'Society & Politics', status: 'wip' },
    { id: 'family', title: 'Family & Relationships', status: 'wip' },
    { id: 'daily_routine', title: 'Daily Routine', status: 'wip' },
    { id: 'time_dates', title: 'Time & Dates', status: 'wip' },
    { id: 'transport', title: 'Transport & Directions', status: 'wip' },
    { id: 'housing', title: 'Housing', status: 'wip' },
    { id: 'nature', title: 'Nature & Environment', status: 'wip' }
];
