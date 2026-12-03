const o1 = { value: 1 };
const o2 = { value: 2 };
const o3 = { value: 3 };
const o4 = { value: 4 };
const o5 = { value: 5 };
const o6 = { value: 6 };
const o7 = { value: 7 };
const o8 = { value: 8 };
const o9 = { value: 9 };
const o10 = { value: 10 };

const a = [o1, o2, o3, o4, o5, o6, o7, o8, o9, o10];
const b = a.map((o) => ({ ...o }));

a.pop();

console.log(a === b);

o1.value = 100;

console.log(a);
console.log(b);
