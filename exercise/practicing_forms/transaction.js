(function () {
    'use strict';

    window.runPracticeUserTransaction = async function (ref, update) {
        let listener;
        try {
            await new Promise(function (resolve, reject) {
                listener = function () { resolve(); };
                ref.on('value', listener, reject);
            });
            return await ref.transaction(update, undefined, false);
        } finally {
            if (listener) ref.off('value', listener);
        }
    };
}());
