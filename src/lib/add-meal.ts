export const ADD_MEAL_EVENT = "nomory:add-meal";

export type AddMealDetail = { date?: string };

function open(detail: AddMealDetail) {
  if (typeof window !== "undefined")
    window.dispatchEvent(new CustomEvent<AddMealDetail>(ADD_MEAL_EVENT, { detail }));
}

export function requestAddMeal() {
  open({});
}

/** Open the add-meal sheet with the date already set (yyyy-mm-dd). */
export function requestAddMealOn(date: string) {
  open({ date });
}
