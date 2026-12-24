// Generated from contract/openapi.json. Do not edit.
"use strict";
export const validateStorefrontProductDto = validate11;
const schema12 = {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"subtitle":{"anyOf":[{"type":"string"},{"type":"null"}]},"description":{"anyOf":[{"type":"string"},{"type":"null"}]},"images":{"type":"array","items":{"type":"string"}},"videoUrl":{"anyOf":[{"type":"string"},{"type":"null"}]},"category":{"anyOf":[{"allOf":[{"$ref":"#/components/schemas/StorefrontCategoryRefDto"}]},{"type":"null"}]},"attributes":{"type":"array","items":{"$ref":"#/components/schemas/StorefrontAttributeDto"}},"isBad":{"type":"boolean","description":"Biologik faol qo‘shimcha — «Dori vositasi emas» yozuvi"},"price":{"type":"number","description":"Tasdiqlangan narx, so‘m"},"deliveryToCenter":{"type":"number","description":"Markazgacha yetkazish, so‘m"},"deliveryToAddress":{"type":"number","description":"Eshikkacha yetkazish, so‘m"},"inStock":{"anyOf":[{"type":"boolean","description":"Omborda bor; null — ombor javob bermadi (noma’lum)"},{"type":"null"}]}},"required":["id","name","subtitle","description","images","videoUrl","category","attributes","isBad","price","deliveryToCenter","deliveryToAddress","inStock"]};
const schema13 = {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"}},"required":["id","name"]};
const schema14 = {"type":"object","properties":{"name":{"type":"string"},"value":{"type":"string"}},"required":["name","value"]};

function validate11(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((((((((((((data.id === undefined) && (missing0 = "id")) || ((data.name === undefined) && (missing0 = "name"))) || ((data.subtitle === undefined) && (missing0 = "subtitle"))) || ((data.description === undefined) && (missing0 = "description"))) || ((data.images === undefined) && (missing0 = "images"))) || ((data.videoUrl === undefined) && (missing0 = "videoUrl"))) || ((data.category === undefined) && (missing0 = "category"))) || ((data.attributes === undefined) && (missing0 = "attributes"))) || ((data.isBad === undefined) && (missing0 = "isBad"))) || ((data.price === undefined) && (missing0 = "price"))) || ((data.deliveryToCenter === undefined) && (missing0 = "deliveryToCenter"))) || ((data.deliveryToAddress === undefined) && (missing0 = "deliveryToAddress"))) || ((data.inStock === undefined) && (missing0 = "inStock"))){
validate11.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate11.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.name !== undefined){
const _errs3 = errors;
if(typeof data.name !== "string"){
validate11.errors = [{instancePath:instancePath+"/name",schemaPath:"#/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.subtitle !== undefined){
let data2 = data.subtitle;
const _errs5 = errors;
const _errs6 = errors;
let valid1 = false;
const _errs7 = errors;
if(typeof data2 !== "string"){
const err0 = {instancePath:instancePath+"/subtitle",schemaPath:"#/properties/subtitle/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
var _valid0 = _errs7 === errors;
valid1 = valid1 || _valid0;
if(!valid1){
const _errs9 = errors;
if(data2 !== null){
const err1 = {instancePath:instancePath+"/subtitle",schemaPath:"#/properties/subtitle/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
var _valid0 = _errs9 === errors;
valid1 = valid1 || _valid0;
}
if(!valid1){
const err2 = {instancePath:instancePath+"/subtitle",schemaPath:"#/properties/subtitle/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
validate11.errors = vErrors;
return false;
}
else {
errors = _errs6;
if(vErrors !== null){
if(_errs6){
vErrors.length = _errs6;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.description !== undefined){
let data3 = data.description;
const _errs11 = errors;
const _errs12 = errors;
let valid2 = false;
const _errs13 = errors;
if(typeof data3 !== "string"){
const err3 = {instancePath:instancePath+"/description",schemaPath:"#/properties/description/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
var _valid1 = _errs13 === errors;
valid2 = valid2 || _valid1;
if(!valid2){
const _errs15 = errors;
if(data3 !== null){
const err4 = {instancePath:instancePath+"/description",schemaPath:"#/properties/description/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
var _valid1 = _errs15 === errors;
valid2 = valid2 || _valid1;
}
if(!valid2){
const err5 = {instancePath:instancePath+"/description",schemaPath:"#/properties/description/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
validate11.errors = vErrors;
return false;
}
else {
errors = _errs12;
if(vErrors !== null){
if(_errs12){
vErrors.length = _errs12;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs11 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.images !== undefined){
let data4 = data.images;
const _errs17 = errors;
if(errors === _errs17){
if(Array.isArray(data4)){
var valid3 = true;
const len0 = data4.length;
for(let i0=0; i0<len0; i0++){
const _errs19 = errors;
if(typeof data4[i0] !== "string"){
validate11.errors = [{instancePath:instancePath+"/images/" + i0,schemaPath:"#/properties/images/items/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid3 = _errs19 === errors;
if(!valid3){
break;
}
}
}
else {
validate11.errors = [{instancePath:instancePath+"/images",schemaPath:"#/properties/images/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs17 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.videoUrl !== undefined){
let data6 = data.videoUrl;
const _errs21 = errors;
const _errs22 = errors;
let valid4 = false;
const _errs23 = errors;
if(typeof data6 !== "string"){
const err6 = {instancePath:instancePath+"/videoUrl",schemaPath:"#/properties/videoUrl/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
var _valid2 = _errs23 === errors;
valid4 = valid4 || _valid2;
if(!valid4){
const _errs25 = errors;
if(data6 !== null){
const err7 = {instancePath:instancePath+"/videoUrl",schemaPath:"#/properties/videoUrl/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
var _valid2 = _errs25 === errors;
valid4 = valid4 || _valid2;
}
if(!valid4){
const err8 = {instancePath:instancePath+"/videoUrl",schemaPath:"#/properties/videoUrl/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
validate11.errors = vErrors;
return false;
}
else {
errors = _errs22;
if(vErrors !== null){
if(_errs22){
vErrors.length = _errs22;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs21 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.category !== undefined){
let data7 = data.category;
const _errs27 = errors;
const _errs28 = errors;
let valid5 = false;
const _errs29 = errors;
const _errs31 = errors;
if(errors === _errs31){
if(data7 && typeof data7 == "object" && !Array.isArray(data7)){
let missing1;
if(((data7.id === undefined) && (missing1 = "id")) || ((data7.name === undefined) && (missing1 = "name"))){
const err9 = {instancePath:instancePath+"/category",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/required",keyword:"required",params:{missingProperty: missing1},message:"must have required property '"+missing1+"'"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
else {
if(data7.id !== undefined){
const _errs33 = errors;
if(typeof data7.id !== "string"){
const err10 = {instancePath:instancePath+"/category/id",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
var valid8 = _errs33 === errors;
}
else {
var valid8 = true;
}
if(valid8){
if(data7.name !== undefined){
const _errs35 = errors;
if(typeof data7.name !== "string"){
const err11 = {instancePath:instancePath+"/category/name",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
}
var valid8 = _errs35 === errors;
}
else {
var valid8 = true;
}
}
}
}
else {
const err12 = {instancePath:instancePath+"/category",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err12];
}
else {
vErrors.push(err12);
}
errors++;
}
}
var _valid3 = _errs29 === errors;
valid5 = valid5 || _valid3;
if(!valid5){
const _errs37 = errors;
if(data7 !== null){
const err13 = {instancePath:instancePath+"/category",schemaPath:"#/properties/category/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err13];
}
else {
vErrors.push(err13);
}
errors++;
}
var _valid3 = _errs37 === errors;
valid5 = valid5 || _valid3;
}
if(!valid5){
const err14 = {instancePath:instancePath+"/category",schemaPath:"#/properties/category/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err14];
}
else {
vErrors.push(err14);
}
errors++;
validate11.errors = vErrors;
return false;
}
else {
errors = _errs28;
if(vErrors !== null){
if(_errs28){
vErrors.length = _errs28;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs27 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.attributes !== undefined){
let data10 = data.attributes;
const _errs39 = errors;
if(errors === _errs39){
if(Array.isArray(data10)){
var valid9 = true;
const len1 = data10.length;
for(let i1=0; i1<len1; i1++){
let data11 = data10[i1];
const _errs41 = errors;
const _errs42 = errors;
if(errors === _errs42){
if(data11 && typeof data11 == "object" && !Array.isArray(data11)){
let missing2;
if(((data11.name === undefined) && (missing2 = "name")) || ((data11.value === undefined) && (missing2 = "value"))){
validate11.errors = [{instancePath:instancePath+"/attributes/" + i1,schemaPath:"#/components/schemas/StorefrontAttributeDto/required",keyword:"required",params:{missingProperty: missing2},message:"must have required property '"+missing2+"'"}];
return false;
}
else {
if(data11.name !== undefined){
const _errs44 = errors;
if(typeof data11.name !== "string"){
validate11.errors = [{instancePath:instancePath+"/attributes/" + i1+"/name",schemaPath:"#/components/schemas/StorefrontAttributeDto/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid11 = _errs44 === errors;
}
else {
var valid11 = true;
}
if(valid11){
if(data11.value !== undefined){
const _errs46 = errors;
if(typeof data11.value !== "string"){
validate11.errors = [{instancePath:instancePath+"/attributes/" + i1+"/value",schemaPath:"#/components/schemas/StorefrontAttributeDto/properties/value/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid11 = _errs46 === errors;
}
else {
var valid11 = true;
}
}
}
}
else {
validate11.errors = [{instancePath:instancePath+"/attributes/" + i1,schemaPath:"#/components/schemas/StorefrontAttributeDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid9 = _errs41 === errors;
if(!valid9){
break;
}
}
}
else {
validate11.errors = [{instancePath:instancePath+"/attributes",schemaPath:"#/properties/attributes/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs39 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.isBad !== undefined){
const _errs48 = errors;
if(typeof data.isBad !== "boolean"){
validate11.errors = [{instancePath:instancePath+"/isBad",schemaPath:"#/properties/isBad/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs48 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.price !== undefined){
const _errs50 = errors;
if(!(typeof data.price == "number")){
validate11.errors = [{instancePath:instancePath+"/price",schemaPath:"#/properties/price/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs50 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.deliveryToCenter !== undefined){
const _errs52 = errors;
if(!(typeof data.deliveryToCenter == "number")){
validate11.errors = [{instancePath:instancePath+"/deliveryToCenter",schemaPath:"#/properties/deliveryToCenter/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs52 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.deliveryToAddress !== undefined){
const _errs54 = errors;
if(!(typeof data.deliveryToAddress == "number")){
validate11.errors = [{instancePath:instancePath+"/deliveryToAddress",schemaPath:"#/properties/deliveryToAddress/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs54 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.inStock !== undefined){
let data18 = data.inStock;
const _errs56 = errors;
const _errs57 = errors;
let valid12 = false;
const _errs58 = errors;
if(typeof data18 !== "boolean"){
const err15 = {instancePath:instancePath+"/inStock",schemaPath:"#/properties/inStock/anyOf/0/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"};
if(vErrors === null){
vErrors = [err15];
}
else {
vErrors.push(err15);
}
errors++;
}
var _valid4 = _errs58 === errors;
valid12 = valid12 || _valid4;
if(!valid12){
const _errs60 = errors;
if(data18 !== null){
const err16 = {instancePath:instancePath+"/inStock",schemaPath:"#/properties/inStock/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err16];
}
else {
vErrors.push(err16);
}
errors++;
}
var _valid4 = _errs60 === errors;
valid12 = valid12 || _valid4;
}
if(!valid12){
const err17 = {instancePath:instancePath+"/inStock",schemaPath:"#/properties/inStock/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err17];
}
else {
vErrors.push(err17);
}
errors++;
validate11.errors = vErrors;
return false;
}
else {
errors = _errs57;
if(vErrors !== null){
if(_errs57){
vErrors.length = _errs57;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs56 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
}
}
}
}
}
}
}
}
else {
validate11.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate11.errors = vErrors;
return errors === 0;
}

export const validateStorefrontProductDetailsDto = validate12;
const schema15 = {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"subtitle":{"anyOf":[{"type":"string"},{"type":"null"}]},"description":{"anyOf":[{"type":"string"},{"type":"null"}]},"images":{"type":"array","items":{"type":"string"}},"videoUrl":{"anyOf":[{"type":"string"},{"type":"null"}]},"category":{"anyOf":[{"allOf":[{"$ref":"#/components/schemas/StorefrontCategoryRefDto"}]},{"type":"null"}]},"attributes":{"type":"array","items":{"$ref":"#/components/schemas/StorefrontAttributeDto"}},"isBad":{"type":"boolean","description":"Biologik faol qo‘shimcha — «Dori vositasi emas» yozuvi"},"price":{"type":"number","description":"Tasdiqlangan narx, so‘m"},"deliveryToCenter":{"type":"number","description":"Markazgacha yetkazish, so‘m"},"deliveryToAddress":{"type":"number","description":"Eshikkacha yetkazish, so‘m"},"inStock":{"anyOf":[{"type":"boolean","description":"Omborda bor; null — ombor javob bermadi (noma’lum)"},{"type":"null"}]},"related":{"description":"«Shu bo‘limdan» — shu kategoriyadagi boshqa mahsulotlar","type":"array","items":{"$ref":"#/components/schemas/StorefrontProductDto"}}},"required":["id","name","subtitle","description","images","videoUrl","category","attributes","isBad","price","deliveryToCenter","deliveryToAddress","inStock","related"]};

function validate12(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if(((((((((((((((data.id === undefined) && (missing0 = "id")) || ((data.name === undefined) && (missing0 = "name"))) || ((data.subtitle === undefined) && (missing0 = "subtitle"))) || ((data.description === undefined) && (missing0 = "description"))) || ((data.images === undefined) && (missing0 = "images"))) || ((data.videoUrl === undefined) && (missing0 = "videoUrl"))) || ((data.category === undefined) && (missing0 = "category"))) || ((data.attributes === undefined) && (missing0 = "attributes"))) || ((data.isBad === undefined) && (missing0 = "isBad"))) || ((data.price === undefined) && (missing0 = "price"))) || ((data.deliveryToCenter === undefined) && (missing0 = "deliveryToCenter"))) || ((data.deliveryToAddress === undefined) && (missing0 = "deliveryToAddress"))) || ((data.inStock === undefined) && (missing0 = "inStock"))) || ((data.related === undefined) && (missing0 = "related"))){
validate12.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate12.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.name !== undefined){
const _errs3 = errors;
if(typeof data.name !== "string"){
validate12.errors = [{instancePath:instancePath+"/name",schemaPath:"#/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.subtitle !== undefined){
let data2 = data.subtitle;
const _errs5 = errors;
const _errs6 = errors;
let valid1 = false;
const _errs7 = errors;
if(typeof data2 !== "string"){
const err0 = {instancePath:instancePath+"/subtitle",schemaPath:"#/properties/subtitle/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
var _valid0 = _errs7 === errors;
valid1 = valid1 || _valid0;
if(!valid1){
const _errs9 = errors;
if(data2 !== null){
const err1 = {instancePath:instancePath+"/subtitle",schemaPath:"#/properties/subtitle/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
var _valid0 = _errs9 === errors;
valid1 = valid1 || _valid0;
}
if(!valid1){
const err2 = {instancePath:instancePath+"/subtitle",schemaPath:"#/properties/subtitle/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
validate12.errors = vErrors;
return false;
}
else {
errors = _errs6;
if(vErrors !== null){
if(_errs6){
vErrors.length = _errs6;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.description !== undefined){
let data3 = data.description;
const _errs11 = errors;
const _errs12 = errors;
let valid2 = false;
const _errs13 = errors;
if(typeof data3 !== "string"){
const err3 = {instancePath:instancePath+"/description",schemaPath:"#/properties/description/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
var _valid1 = _errs13 === errors;
valid2 = valid2 || _valid1;
if(!valid2){
const _errs15 = errors;
if(data3 !== null){
const err4 = {instancePath:instancePath+"/description",schemaPath:"#/properties/description/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
var _valid1 = _errs15 === errors;
valid2 = valid2 || _valid1;
}
if(!valid2){
const err5 = {instancePath:instancePath+"/description",schemaPath:"#/properties/description/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
validate12.errors = vErrors;
return false;
}
else {
errors = _errs12;
if(vErrors !== null){
if(_errs12){
vErrors.length = _errs12;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs11 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.images !== undefined){
let data4 = data.images;
const _errs17 = errors;
if(errors === _errs17){
if(Array.isArray(data4)){
var valid3 = true;
const len0 = data4.length;
for(let i0=0; i0<len0; i0++){
const _errs19 = errors;
if(typeof data4[i0] !== "string"){
validate12.errors = [{instancePath:instancePath+"/images/" + i0,schemaPath:"#/properties/images/items/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid3 = _errs19 === errors;
if(!valid3){
break;
}
}
}
else {
validate12.errors = [{instancePath:instancePath+"/images",schemaPath:"#/properties/images/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs17 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.videoUrl !== undefined){
let data6 = data.videoUrl;
const _errs21 = errors;
const _errs22 = errors;
let valid4 = false;
const _errs23 = errors;
if(typeof data6 !== "string"){
const err6 = {instancePath:instancePath+"/videoUrl",schemaPath:"#/properties/videoUrl/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
var _valid2 = _errs23 === errors;
valid4 = valid4 || _valid2;
if(!valid4){
const _errs25 = errors;
if(data6 !== null){
const err7 = {instancePath:instancePath+"/videoUrl",schemaPath:"#/properties/videoUrl/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
var _valid2 = _errs25 === errors;
valid4 = valid4 || _valid2;
}
if(!valid4){
const err8 = {instancePath:instancePath+"/videoUrl",schemaPath:"#/properties/videoUrl/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
validate12.errors = vErrors;
return false;
}
else {
errors = _errs22;
if(vErrors !== null){
if(_errs22){
vErrors.length = _errs22;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs21 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.category !== undefined){
let data7 = data.category;
const _errs27 = errors;
const _errs28 = errors;
let valid5 = false;
const _errs29 = errors;
const _errs31 = errors;
if(errors === _errs31){
if(data7 && typeof data7 == "object" && !Array.isArray(data7)){
let missing1;
if(((data7.id === undefined) && (missing1 = "id")) || ((data7.name === undefined) && (missing1 = "name"))){
const err9 = {instancePath:instancePath+"/category",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/required",keyword:"required",params:{missingProperty: missing1},message:"must have required property '"+missing1+"'"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
else {
if(data7.id !== undefined){
const _errs33 = errors;
if(typeof data7.id !== "string"){
const err10 = {instancePath:instancePath+"/category/id",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
var valid8 = _errs33 === errors;
}
else {
var valid8 = true;
}
if(valid8){
if(data7.name !== undefined){
const _errs35 = errors;
if(typeof data7.name !== "string"){
const err11 = {instancePath:instancePath+"/category/name",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
}
var valid8 = _errs35 === errors;
}
else {
var valid8 = true;
}
}
}
}
else {
const err12 = {instancePath:instancePath+"/category",schemaPath:"#/components/schemas/StorefrontCategoryRefDto/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err12];
}
else {
vErrors.push(err12);
}
errors++;
}
}
var _valid3 = _errs29 === errors;
valid5 = valid5 || _valid3;
if(!valid5){
const _errs37 = errors;
if(data7 !== null){
const err13 = {instancePath:instancePath+"/category",schemaPath:"#/properties/category/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err13];
}
else {
vErrors.push(err13);
}
errors++;
}
var _valid3 = _errs37 === errors;
valid5 = valid5 || _valid3;
}
if(!valid5){
const err14 = {instancePath:instancePath+"/category",schemaPath:"#/properties/category/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err14];
}
else {
vErrors.push(err14);
}
errors++;
validate12.errors = vErrors;
return false;
}
else {
errors = _errs28;
if(vErrors !== null){
if(_errs28){
vErrors.length = _errs28;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs27 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.attributes !== undefined){
let data10 = data.attributes;
const _errs39 = errors;
if(errors === _errs39){
if(Array.isArray(data10)){
var valid9 = true;
const len1 = data10.length;
for(let i1=0; i1<len1; i1++){
let data11 = data10[i1];
const _errs41 = errors;
const _errs42 = errors;
if(errors === _errs42){
if(data11 && typeof data11 == "object" && !Array.isArray(data11)){
let missing2;
if(((data11.name === undefined) && (missing2 = "name")) || ((data11.value === undefined) && (missing2 = "value"))){
validate12.errors = [{instancePath:instancePath+"/attributes/" + i1,schemaPath:"#/components/schemas/StorefrontAttributeDto/required",keyword:"required",params:{missingProperty: missing2},message:"must have required property '"+missing2+"'"}];
return false;
}
else {
if(data11.name !== undefined){
const _errs44 = errors;
if(typeof data11.name !== "string"){
validate12.errors = [{instancePath:instancePath+"/attributes/" + i1+"/name",schemaPath:"#/components/schemas/StorefrontAttributeDto/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid11 = _errs44 === errors;
}
else {
var valid11 = true;
}
if(valid11){
if(data11.value !== undefined){
const _errs46 = errors;
if(typeof data11.value !== "string"){
validate12.errors = [{instancePath:instancePath+"/attributes/" + i1+"/value",schemaPath:"#/components/schemas/StorefrontAttributeDto/properties/value/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid11 = _errs46 === errors;
}
else {
var valid11 = true;
}
}
}
}
else {
validate12.errors = [{instancePath:instancePath+"/attributes/" + i1,schemaPath:"#/components/schemas/StorefrontAttributeDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid9 = _errs41 === errors;
if(!valid9){
break;
}
}
}
else {
validate12.errors = [{instancePath:instancePath+"/attributes",schemaPath:"#/properties/attributes/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs39 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.isBad !== undefined){
const _errs48 = errors;
if(typeof data.isBad !== "boolean"){
validate12.errors = [{instancePath:instancePath+"/isBad",schemaPath:"#/properties/isBad/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs48 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.price !== undefined){
const _errs50 = errors;
if(!(typeof data.price == "number")){
validate12.errors = [{instancePath:instancePath+"/price",schemaPath:"#/properties/price/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs50 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.deliveryToCenter !== undefined){
const _errs52 = errors;
if(!(typeof data.deliveryToCenter == "number")){
validate12.errors = [{instancePath:instancePath+"/deliveryToCenter",schemaPath:"#/properties/deliveryToCenter/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs52 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.deliveryToAddress !== undefined){
const _errs54 = errors;
if(!(typeof data.deliveryToAddress == "number")){
validate12.errors = [{instancePath:instancePath+"/deliveryToAddress",schemaPath:"#/properties/deliveryToAddress/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs54 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.inStock !== undefined){
let data18 = data.inStock;
const _errs56 = errors;
const _errs57 = errors;
let valid12 = false;
const _errs58 = errors;
if(typeof data18 !== "boolean"){
const err15 = {instancePath:instancePath+"/inStock",schemaPath:"#/properties/inStock/anyOf/0/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"};
if(vErrors === null){
vErrors = [err15];
}
else {
vErrors.push(err15);
}
errors++;
}
var _valid4 = _errs58 === errors;
valid12 = valid12 || _valid4;
if(!valid12){
const _errs60 = errors;
if(data18 !== null){
const err16 = {instancePath:instancePath+"/inStock",schemaPath:"#/properties/inStock/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err16];
}
else {
vErrors.push(err16);
}
errors++;
}
var _valid4 = _errs60 === errors;
valid12 = valid12 || _valid4;
}
if(!valid12){
const err17 = {instancePath:instancePath+"/inStock",schemaPath:"#/properties/inStock/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err17];
}
else {
vErrors.push(err17);
}
errors++;
validate12.errors = vErrors;
return false;
}
else {
errors = _errs57;
if(vErrors !== null){
if(_errs57){
vErrors.length = _errs57;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs56 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.related !== undefined){
let data19 = data.related;
const _errs62 = errors;
if(errors === _errs62){
if(Array.isArray(data19)){
var valid13 = true;
const len2 = data19.length;
for(let i2=0; i2<len2; i2++){
const _errs64 = errors;
if(!(validate11(data19[i2], {instancePath:instancePath+"/related/" + i2,parentData:data19,parentDataProperty:i2,rootData}))){
vErrors = vErrors === null ? validate11.errors : vErrors.concat(validate11.errors);
errors = vErrors.length;
}
var valid13 = _errs64 === errors;
if(!valid13){
break;
}
}
}
else {
validate12.errors = [{instancePath:instancePath+"/related",schemaPath:"#/properties/related/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs62 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
}
}
}
}
}
}
}
}
}
else {
validate12.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate12.errors = vErrors;
return errors === 0;
}

export const validateStorefrontProductsPageDto = validate14;
const schema18 = {"type":"object","properties":{"items":{"type":"array","items":{"$ref":"#/components/schemas/StorefrontProductDto"}},"total":{"type":"number"},"page":{"type":"number"},"limit":{"type":"number"},"totalPages":{"type":"number"}},"required":["items","total","page","limit","totalPages"]};

function validate14(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((((data.items === undefined) && (missing0 = "items")) || ((data.total === undefined) && (missing0 = "total"))) || ((data.page === undefined) && (missing0 = "page"))) || ((data.limit === undefined) && (missing0 = "limit"))) || ((data.totalPages === undefined) && (missing0 = "totalPages"))){
validate14.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.items !== undefined){
let data0 = data.items;
const _errs1 = errors;
if(errors === _errs1){
if(Array.isArray(data0)){
var valid1 = true;
const len0 = data0.length;
for(let i0=0; i0<len0; i0++){
const _errs3 = errors;
if(!(validate11(data0[i0], {instancePath:instancePath+"/items/" + i0,parentData:data0,parentDataProperty:i0,rootData}))){
vErrors = vErrors === null ? validate11.errors : vErrors.concat(validate11.errors);
errors = vErrors.length;
}
var valid1 = _errs3 === errors;
if(!valid1){
break;
}
}
}
else {
validate14.errors = [{instancePath:instancePath+"/items",schemaPath:"#/properties/items/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.total !== undefined){
const _errs4 = errors;
if(!(typeof data.total == "number")){
validate14.errors = [{instancePath:instancePath+"/total",schemaPath:"#/properties/total/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs4 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.page !== undefined){
const _errs6 = errors;
if(!(typeof data.page == "number")){
validate14.errors = [{instancePath:instancePath+"/page",schemaPath:"#/properties/page/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs6 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.limit !== undefined){
const _errs8 = errors;
if(!(typeof data.limit == "number")){
validate14.errors = [{instancePath:instancePath+"/limit",schemaPath:"#/properties/limit/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs8 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.totalPages !== undefined){
const _errs10 = errors;
if(!(typeof data.totalPages == "number")){
validate14.errors = [{instancePath:instancePath+"/totalPages",schemaPath:"#/properties/totalPages/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs10 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
else {
validate14.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate14.errors = vErrors;
return errors === 0;
}

export const validateCategoryTreeDto = validate16;
const schema19 = {"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"slug":{"type":"string"},"parentId":{"anyOf":[{"type":"string"},{"type":"null"}]},"iconUrl":{"anyOf":[{"type":"string"},{"type":"null"}]},"sortOrder":{"type":"number"},"isActive":{"type":"boolean"},"isBad":{"anyOf":[{"type":"boolean","description":"Toifaning o‘z belgisi; null — ota toifadan"},{"type":"null"}]},"expiryTracked":{"anyOf":[{"type":"boolean","description":"Toifaning o‘z belgisi; null — ota toifadan"},{"type":"null"}]},"children":{"type":"array","items":{"$ref":"#/components/schemas/CategoryTreeDto"}}},"required":["id","name","slug","parentId","iconUrl","sortOrder","isActive","isBad","expiryTracked","children"]};
const wrapper0 = {validate: validate16};

function validate16(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if(((((((((((data.id === undefined) && (missing0 = "id")) || ((data.name === undefined) && (missing0 = "name"))) || ((data.slug === undefined) && (missing0 = "slug"))) || ((data.parentId === undefined) && (missing0 = "parentId"))) || ((data.iconUrl === undefined) && (missing0 = "iconUrl"))) || ((data.sortOrder === undefined) && (missing0 = "sortOrder"))) || ((data.isActive === undefined) && (missing0 = "isActive"))) || ((data.isBad === undefined) && (missing0 = "isBad"))) || ((data.expiryTracked === undefined) && (missing0 = "expiryTracked"))) || ((data.children === undefined) && (missing0 = "children"))){
validate16.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate16.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.name !== undefined){
const _errs3 = errors;
if(typeof data.name !== "string"){
validate16.errors = [{instancePath:instancePath+"/name",schemaPath:"#/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.slug !== undefined){
const _errs5 = errors;
if(typeof data.slug !== "string"){
validate16.errors = [{instancePath:instancePath+"/slug",schemaPath:"#/properties/slug/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.parentId !== undefined){
let data3 = data.parentId;
const _errs7 = errors;
const _errs8 = errors;
let valid1 = false;
const _errs9 = errors;
if(typeof data3 !== "string"){
const err0 = {instancePath:instancePath+"/parentId",schemaPath:"#/properties/parentId/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
var _valid0 = _errs9 === errors;
valid1 = valid1 || _valid0;
if(!valid1){
const _errs11 = errors;
if(data3 !== null){
const err1 = {instancePath:instancePath+"/parentId",schemaPath:"#/properties/parentId/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
var _valid0 = _errs11 === errors;
valid1 = valid1 || _valid0;
}
if(!valid1){
const err2 = {instancePath:instancePath+"/parentId",schemaPath:"#/properties/parentId/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
validate16.errors = vErrors;
return false;
}
else {
errors = _errs8;
if(vErrors !== null){
if(_errs8){
vErrors.length = _errs8;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs7 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.iconUrl !== undefined){
let data4 = data.iconUrl;
const _errs13 = errors;
const _errs14 = errors;
let valid2 = false;
const _errs15 = errors;
if(typeof data4 !== "string"){
const err3 = {instancePath:instancePath+"/iconUrl",schemaPath:"#/properties/iconUrl/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
var _valid1 = _errs15 === errors;
valid2 = valid2 || _valid1;
if(!valid2){
const _errs17 = errors;
if(data4 !== null){
const err4 = {instancePath:instancePath+"/iconUrl",schemaPath:"#/properties/iconUrl/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
var _valid1 = _errs17 === errors;
valid2 = valid2 || _valid1;
}
if(!valid2){
const err5 = {instancePath:instancePath+"/iconUrl",schemaPath:"#/properties/iconUrl/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
validate16.errors = vErrors;
return false;
}
else {
errors = _errs14;
if(vErrors !== null){
if(_errs14){
vErrors.length = _errs14;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs13 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.sortOrder !== undefined){
const _errs19 = errors;
if(!(typeof data.sortOrder == "number")){
validate16.errors = [{instancePath:instancePath+"/sortOrder",schemaPath:"#/properties/sortOrder/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs19 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.isActive !== undefined){
const _errs21 = errors;
if(typeof data.isActive !== "boolean"){
validate16.errors = [{instancePath:instancePath+"/isActive",schemaPath:"#/properties/isActive/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs21 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.isBad !== undefined){
let data7 = data.isBad;
const _errs23 = errors;
const _errs24 = errors;
let valid3 = false;
const _errs25 = errors;
if(typeof data7 !== "boolean"){
const err6 = {instancePath:instancePath+"/isBad",schemaPath:"#/properties/isBad/anyOf/0/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
var _valid2 = _errs25 === errors;
valid3 = valid3 || _valid2;
if(!valid3){
const _errs27 = errors;
if(data7 !== null){
const err7 = {instancePath:instancePath+"/isBad",schemaPath:"#/properties/isBad/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
var _valid2 = _errs27 === errors;
valid3 = valid3 || _valid2;
}
if(!valid3){
const err8 = {instancePath:instancePath+"/isBad",schemaPath:"#/properties/isBad/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
validate16.errors = vErrors;
return false;
}
else {
errors = _errs24;
if(vErrors !== null){
if(_errs24){
vErrors.length = _errs24;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs23 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.expiryTracked !== undefined){
let data8 = data.expiryTracked;
const _errs29 = errors;
const _errs30 = errors;
let valid4 = false;
const _errs31 = errors;
if(typeof data8 !== "boolean"){
const err9 = {instancePath:instancePath+"/expiryTracked",schemaPath:"#/properties/expiryTracked/anyOf/0/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
var _valid3 = _errs31 === errors;
valid4 = valid4 || _valid3;
if(!valid4){
const _errs33 = errors;
if(data8 !== null){
const err10 = {instancePath:instancePath+"/expiryTracked",schemaPath:"#/properties/expiryTracked/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
var _valid3 = _errs33 === errors;
valid4 = valid4 || _valid3;
}
if(!valid4){
const err11 = {instancePath:instancePath+"/expiryTracked",schemaPath:"#/properties/expiryTracked/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
validate16.errors = vErrors;
return false;
}
else {
errors = _errs30;
if(vErrors !== null){
if(_errs30){
vErrors.length = _errs30;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs29 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.children !== undefined){
let data9 = data.children;
const _errs35 = errors;
if(errors === _errs35){
if(Array.isArray(data9)){
var valid5 = true;
const len0 = data9.length;
for(let i0=0; i0<len0; i0++){
const _errs37 = errors;
if(!(wrapper0.validate(data9[i0], {instancePath:instancePath+"/children/" + i0,parentData:data9,parentDataProperty:i0,rootData}))){
vErrors = vErrors === null ? wrapper0.validate.errors : vErrors.concat(wrapper0.validate.errors);
errors = vErrors.length;
}
var valid5 = _errs37 === errors;
if(!valid5){
break;
}
}
}
else {
validate16.errors = [{instancePath:instancePath+"/children",schemaPath:"#/properties/children/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs35 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
}
}
}
}
}
else {
validate16.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate16.errors = vErrors;
return errors === 0;
}

export const validateStorefrontCartDto = validate17;
const schema20 = {"type":"object","properties":{"items":{"type":"array","items":{"$ref":"#/components/schemas/StorefrontCartLineDto"}},"totalAmount":{"type":"number","description":"Tovarlar, so‘m (yetkazishsiz)"},"totalQuantity":{"type":"number"},"weightGrams":{"anyOf":[{"type":"number","description":"BE-131: posilkaning jami og‘irligi, gramm (BUY-4); bo‘sh savatda 0, katalog javob bermasa null"},{"type":"null"}]},"delivery":{"anyOf":[{"description":"BE-131: butun posilka yetkazishi. Bo‘sh savatda yoki katalog hisoblay olmasa (mahsulot topilmadi, javob yo‘q) null","allOf":[{"$ref":"#/components/schemas/StorefrontCartDeliveryDto"}]},{"type":"null"}]},"grandTotal":{"anyOf":[{"type":"number","description":"BE-131 (SF-05 «Jami»): tovarlar + yetkazish (`totalAmount` + `delivery.fee`), so‘m; `delivery` null bo‘lsa null"},{"type":"null"}]}},"required":["items","totalAmount","totalQuantity","weightGrams","delivery","grandTotal"]};
const schema21 = {"type":"object","properties":{"id":{"type":"string"},"productId":{"type":"string"},"productName":{"type":"string"},"imageUrl":{"anyOf":[{"type":"string"},{"type":"null"}]},"quantity":{"type":"number"},"unitPrice":{"type":"number","description":"Savatga qo‘shilgandagi tasdiqlangan narx"},"lineTotal":{"type":"number"}},"required":["id","productId","productName","imageUrl","quantity","unitPrice","lineTotal"]};
const schema22 = {"type":"object","properties":{"whereDeliver":{"type":"string","enum":["ADDRESS","CENTER"],"description":"Hisoblangan yetkazish turi (so‘rovdagi `whereDeliver`)"},"fee":{"type":"number","description":"Mijozga ko‘rinadigan yetkazish, butun posilka uchun, so‘m; 0 — bepul. Operator kartasidagi `deliveryFee` va SMS dagi yetkazish bilan bir xil (3 kg dan og‘ir posilkada tarif farqi qo‘shiladi)"},"mode":{"type":"string","enum":["SEPARATE","PARTIAL","FREE"],"description":"Yetkazish rejimi: SEPARATE — alohida, PARTIAL — qisman, FREE — bepul (posilkadagi hamma tovar bepul bo‘lsa)"},"options":{"anyOf":[{"type":"object","properties":{"CENTER":{"type":"number"},"ADDRESS":{"type":"number"}},"additionalProperties":false,"description":"Shu posilka uchun ikkala yetkazish turi, so‘m (tanlov tugmalari uchun; tanlangani `fee` ga teng). Katalog tanlanmagan turni bermasa null"},{"type":"null"}]}},"required":["whereDeliver","fee","mode","options"]};

function validate17(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if(((((((data.items === undefined) && (missing0 = "items")) || ((data.totalAmount === undefined) && (missing0 = "totalAmount"))) || ((data.totalQuantity === undefined) && (missing0 = "totalQuantity"))) || ((data.weightGrams === undefined) && (missing0 = "weightGrams"))) || ((data.delivery === undefined) && (missing0 = "delivery"))) || ((data.grandTotal === undefined) && (missing0 = "grandTotal"))){
validate17.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.items !== undefined){
let data0 = data.items;
const _errs1 = errors;
if(errors === _errs1){
if(Array.isArray(data0)){
var valid1 = true;
const len0 = data0.length;
for(let i0=0; i0<len0; i0++){
let data1 = data0[i0];
const _errs3 = errors;
const _errs4 = errors;
if(errors === _errs4){
if(data1 && typeof data1 == "object" && !Array.isArray(data1)){
let missing1;
if((((((((data1.id === undefined) && (missing1 = "id")) || ((data1.productId === undefined) && (missing1 = "productId"))) || ((data1.productName === undefined) && (missing1 = "productName"))) || ((data1.imageUrl === undefined) && (missing1 = "imageUrl"))) || ((data1.quantity === undefined) && (missing1 = "quantity"))) || ((data1.unitPrice === undefined) && (missing1 = "unitPrice"))) || ((data1.lineTotal === undefined) && (missing1 = "lineTotal"))){
validate17.errors = [{instancePath:instancePath+"/items/" + i0,schemaPath:"#/components/schemas/StorefrontCartLineDto/required",keyword:"required",params:{missingProperty: missing1},message:"must have required property '"+missing1+"'"}];
return false;
}
else {
if(data1.id !== undefined){
const _errs6 = errors;
if(typeof data1.id !== "string"){
validate17.errors = [{instancePath:instancePath+"/items/" + i0+"/id",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid3 = _errs6 === errors;
}
else {
var valid3 = true;
}
if(valid3){
if(data1.productId !== undefined){
const _errs8 = errors;
if(typeof data1.productId !== "string"){
validate17.errors = [{instancePath:instancePath+"/items/" + i0+"/productId",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/productId/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid3 = _errs8 === errors;
}
else {
var valid3 = true;
}
if(valid3){
if(data1.productName !== undefined){
const _errs10 = errors;
if(typeof data1.productName !== "string"){
validate17.errors = [{instancePath:instancePath+"/items/" + i0+"/productName",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/productName/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid3 = _errs10 === errors;
}
else {
var valid3 = true;
}
if(valid3){
if(data1.imageUrl !== undefined){
let data5 = data1.imageUrl;
const _errs12 = errors;
const _errs13 = errors;
let valid4 = false;
const _errs14 = errors;
if(typeof data5 !== "string"){
const err0 = {instancePath:instancePath+"/items/" + i0+"/imageUrl",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/imageUrl/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
var _valid0 = _errs14 === errors;
valid4 = valid4 || _valid0;
if(!valid4){
const _errs16 = errors;
if(data5 !== null){
const err1 = {instancePath:instancePath+"/items/" + i0+"/imageUrl",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/imageUrl/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
var _valid0 = _errs16 === errors;
valid4 = valid4 || _valid0;
}
if(!valid4){
const err2 = {instancePath:instancePath+"/items/" + i0+"/imageUrl",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/imageUrl/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
validate17.errors = vErrors;
return false;
}
else {
errors = _errs13;
if(vErrors !== null){
if(_errs13){
vErrors.length = _errs13;
}
else {
vErrors = null;
}
}
}
var valid3 = _errs12 === errors;
}
else {
var valid3 = true;
}
if(valid3){
if(data1.quantity !== undefined){
const _errs18 = errors;
if(!(typeof data1.quantity == "number")){
validate17.errors = [{instancePath:instancePath+"/items/" + i0+"/quantity",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/quantity/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid3 = _errs18 === errors;
}
else {
var valid3 = true;
}
if(valid3){
if(data1.unitPrice !== undefined){
const _errs20 = errors;
if(!(typeof data1.unitPrice == "number")){
validate17.errors = [{instancePath:instancePath+"/items/" + i0+"/unitPrice",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/unitPrice/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid3 = _errs20 === errors;
}
else {
var valid3 = true;
}
if(valid3){
if(data1.lineTotal !== undefined){
const _errs22 = errors;
if(!(typeof data1.lineTotal == "number")){
validate17.errors = [{instancePath:instancePath+"/items/" + i0+"/lineTotal",schemaPath:"#/components/schemas/StorefrontCartLineDto/properties/lineTotal/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid3 = _errs22 === errors;
}
else {
var valid3 = true;
}
}
}
}
}
}
}
}
}
else {
validate17.errors = [{instancePath:instancePath+"/items/" + i0,schemaPath:"#/components/schemas/StorefrontCartLineDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid1 = _errs3 === errors;
if(!valid1){
break;
}
}
}
else {
validate17.errors = [{instancePath:instancePath+"/items",schemaPath:"#/properties/items/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.totalAmount !== undefined){
const _errs24 = errors;
if(!(typeof data.totalAmount == "number")){
validate17.errors = [{instancePath:instancePath+"/totalAmount",schemaPath:"#/properties/totalAmount/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs24 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.totalQuantity !== undefined){
const _errs26 = errors;
if(!(typeof data.totalQuantity == "number")){
validate17.errors = [{instancePath:instancePath+"/totalQuantity",schemaPath:"#/properties/totalQuantity/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs26 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.weightGrams !== undefined){
let data11 = data.weightGrams;
const _errs28 = errors;
const _errs29 = errors;
let valid5 = false;
const _errs30 = errors;
if(!(typeof data11 == "number")){
const err3 = {instancePath:instancePath+"/weightGrams",schemaPath:"#/properties/weightGrams/anyOf/0/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
var _valid1 = _errs30 === errors;
valid5 = valid5 || _valid1;
if(!valid5){
const _errs32 = errors;
if(data11 !== null){
const err4 = {instancePath:instancePath+"/weightGrams",schemaPath:"#/properties/weightGrams/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
var _valid1 = _errs32 === errors;
valid5 = valid5 || _valid1;
}
if(!valid5){
const err5 = {instancePath:instancePath+"/weightGrams",schemaPath:"#/properties/weightGrams/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
validate17.errors = vErrors;
return false;
}
else {
errors = _errs29;
if(vErrors !== null){
if(_errs29){
vErrors.length = _errs29;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs28 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.delivery !== undefined){
let data12 = data.delivery;
const _errs34 = errors;
const _errs35 = errors;
let valid6 = false;
const _errs36 = errors;
const _errs38 = errors;
if(errors === _errs38){
if(data12 && typeof data12 == "object" && !Array.isArray(data12)){
let missing2;
if(((((data12.whereDeliver === undefined) && (missing2 = "whereDeliver")) || ((data12.fee === undefined) && (missing2 = "fee"))) || ((data12.mode === undefined) && (missing2 = "mode"))) || ((data12.options === undefined) && (missing2 = "options"))){
const err6 = {instancePath:instancePath+"/delivery",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/required",keyword:"required",params:{missingProperty: missing2},message:"must have required property '"+missing2+"'"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
else {
if(data12.whereDeliver !== undefined){
let data13 = data12.whereDeliver;
const _errs40 = errors;
if(typeof data13 !== "string"){
const err7 = {instancePath:instancePath+"/delivery/whereDeliver",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/whereDeliver/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
if(!((data13 === "ADDRESS") || (data13 === "CENTER"))){
const err8 = {instancePath:instancePath+"/delivery/whereDeliver",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/whereDeliver/enum",keyword:"enum",params:{allowedValues: schema22.properties.whereDeliver.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
}
var valid9 = _errs40 === errors;
}
else {
var valid9 = true;
}
if(valid9){
if(data12.fee !== undefined){
const _errs42 = errors;
if(!(typeof data12.fee == "number")){
const err9 = {instancePath:instancePath+"/delivery/fee",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/fee/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
var valid9 = _errs42 === errors;
}
else {
var valid9 = true;
}
if(valid9){
if(data12.mode !== undefined){
let data15 = data12.mode;
const _errs44 = errors;
if(typeof data15 !== "string"){
const err10 = {instancePath:instancePath+"/delivery/mode",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/mode/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
if(!(((data15 === "SEPARATE") || (data15 === "PARTIAL")) || (data15 === "FREE"))){
const err11 = {instancePath:instancePath+"/delivery/mode",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/mode/enum",keyword:"enum",params:{allowedValues: schema22.properties.mode.enum},message:"must be equal to one of the allowed values"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
}
var valid9 = _errs44 === errors;
}
else {
var valid9 = true;
}
if(valid9){
if(data12.options !== undefined){
let data16 = data12.options;
const _errs46 = errors;
const _errs47 = errors;
let valid10 = false;
const _errs48 = errors;
if(errors === _errs48){
if(data16 && typeof data16 == "object" && !Array.isArray(data16)){
const _errs50 = errors;
for(const key0 in data16){
if(!((key0 === "CENTER") || (key0 === "ADDRESS"))){
const err12 = {instancePath:instancePath+"/delivery/options",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/options/anyOf/0/additionalProperties",keyword:"additionalProperties",params:{additionalProperty: key0},message:"must NOT have additional properties"};
if(vErrors === null){
vErrors = [err12];
}
else {
vErrors.push(err12);
}
errors++;
break;
}
}
if(_errs50 === errors){
if(data16.CENTER !== undefined){
const _errs51 = errors;
if(!(typeof data16.CENTER == "number")){
const err13 = {instancePath:instancePath+"/delivery/options/CENTER",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/options/anyOf/0/properties/CENTER/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err13];
}
else {
vErrors.push(err13);
}
errors++;
}
var valid11 = _errs51 === errors;
}
else {
var valid11 = true;
}
if(valid11){
if(data16.ADDRESS !== undefined){
const _errs53 = errors;
if(!(typeof data16.ADDRESS == "number")){
const err14 = {instancePath:instancePath+"/delivery/options/ADDRESS",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/options/anyOf/0/properties/ADDRESS/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err14];
}
else {
vErrors.push(err14);
}
errors++;
}
var valid11 = _errs53 === errors;
}
else {
var valid11 = true;
}
}
}
}
else {
const err15 = {instancePath:instancePath+"/delivery/options",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/options/anyOf/0/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err15];
}
else {
vErrors.push(err15);
}
errors++;
}
}
var _valid3 = _errs48 === errors;
valid10 = valid10 || _valid3;
if(!valid10){
const _errs55 = errors;
if(data16 !== null){
const err16 = {instancePath:instancePath+"/delivery/options",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/options/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err16];
}
else {
vErrors.push(err16);
}
errors++;
}
var _valid3 = _errs55 === errors;
valid10 = valid10 || _valid3;
}
if(!valid10){
const err17 = {instancePath:instancePath+"/delivery/options",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/properties/options/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err17];
}
else {
vErrors.push(err17);
}
errors++;
}
else {
errors = _errs47;
if(vErrors !== null){
if(_errs47){
vErrors.length = _errs47;
}
else {
vErrors = null;
}
}
}
var valid9 = _errs46 === errors;
}
else {
var valid9 = true;
}
}
}
}
}
}
else {
const err18 = {instancePath:instancePath+"/delivery",schemaPath:"#/components/schemas/StorefrontCartDeliveryDto/type",keyword:"type",params:{type: "object"},message:"must be object"};
if(vErrors === null){
vErrors = [err18];
}
else {
vErrors.push(err18);
}
errors++;
}
}
var _valid2 = _errs36 === errors;
valid6 = valid6 || _valid2;
if(!valid6){
const _errs57 = errors;
if(data12 !== null){
const err19 = {instancePath:instancePath+"/delivery",schemaPath:"#/properties/delivery/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err19];
}
else {
vErrors.push(err19);
}
errors++;
}
var _valid2 = _errs57 === errors;
valid6 = valid6 || _valid2;
}
if(!valid6){
const err20 = {instancePath:instancePath+"/delivery",schemaPath:"#/properties/delivery/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err20];
}
else {
vErrors.push(err20);
}
errors++;
validate17.errors = vErrors;
return false;
}
else {
errors = _errs35;
if(vErrors !== null){
if(_errs35){
vErrors.length = _errs35;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs34 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.grandTotal !== undefined){
let data19 = data.grandTotal;
const _errs59 = errors;
const _errs60 = errors;
let valid12 = false;
const _errs61 = errors;
if(!(typeof data19 == "number")){
const err21 = {instancePath:instancePath+"/grandTotal",schemaPath:"#/properties/grandTotal/anyOf/0/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err21];
}
else {
vErrors.push(err21);
}
errors++;
}
var _valid4 = _errs61 === errors;
valid12 = valid12 || _valid4;
if(!valid12){
const _errs63 = errors;
if(data19 !== null){
const err22 = {instancePath:instancePath+"/grandTotal",schemaPath:"#/properties/grandTotal/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err22];
}
else {
vErrors.push(err22);
}
errors++;
}
var _valid4 = _errs63 === errors;
valid12 = valid12 || _valid4;
}
if(!valid12){
const err23 = {instancePath:instancePath+"/grandTotal",schemaPath:"#/properties/grandTotal/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err23];
}
else {
vErrors.push(err23);
}
errors++;
validate17.errors = vErrors;
return false;
}
else {
errors = _errs60;
if(vErrors !== null){
if(_errs60){
vErrors.length = _errs60;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs59 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
}
else {
validate17.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate17.errors = vErrors;
return errors === 0;
}

export const validateStorefrontBannerDto = validate18;
const schema23 = {"type":"object","properties":{"id":{"type":"string"},"title":{"type":"string"},"imageUrl":{"type":"string"},"linkUrl":{"anyOf":[{"type":"string"},{"type":"null"}]},"sortOrder":{"type":"number"}},"required":["id","title","imageUrl","linkUrl","sortOrder"]};

function validate18(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((((data.id === undefined) && (missing0 = "id")) || ((data.title === undefined) && (missing0 = "title"))) || ((data.imageUrl === undefined) && (missing0 = "imageUrl"))) || ((data.linkUrl === undefined) && (missing0 = "linkUrl"))) || ((data.sortOrder === undefined) && (missing0 = "sortOrder"))){
validate18.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate18.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.title !== undefined){
const _errs3 = errors;
if(typeof data.title !== "string"){
validate18.errors = [{instancePath:instancePath+"/title",schemaPath:"#/properties/title/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.imageUrl !== undefined){
const _errs5 = errors;
if(typeof data.imageUrl !== "string"){
validate18.errors = [{instancePath:instancePath+"/imageUrl",schemaPath:"#/properties/imageUrl/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.linkUrl !== undefined){
let data3 = data.linkUrl;
const _errs7 = errors;
const _errs8 = errors;
let valid1 = false;
const _errs9 = errors;
if(typeof data3 !== "string"){
const err0 = {instancePath:instancePath+"/linkUrl",schemaPath:"#/properties/linkUrl/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
var _valid0 = _errs9 === errors;
valid1 = valid1 || _valid0;
if(!valid1){
const _errs11 = errors;
if(data3 !== null){
const err1 = {instancePath:instancePath+"/linkUrl",schemaPath:"#/properties/linkUrl/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
var _valid0 = _errs11 === errors;
valid1 = valid1 || _valid0;
}
if(!valid1){
const err2 = {instancePath:instancePath+"/linkUrl",schemaPath:"#/properties/linkUrl/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
validate18.errors = vErrors;
return false;
}
else {
errors = _errs8;
if(vErrors !== null){
if(_errs8){
vErrors.length = _errs8;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs7 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.sortOrder !== undefined){
const _errs13 = errors;
if(!(typeof data.sortOrder == "number")){
validate18.errors = [{instancePath:instancePath+"/sortOrder",schemaPath:"#/properties/sortOrder/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs13 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
else {
validate18.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate18.errors = vErrors;
return errors === 0;
}

export const validateStorefrontCollectionDto = validate19;
const schema24 = {"type":"object","properties":{"id":{"type":"string"},"title":{"type":"string"},"products":{"description":"Faqat sotuvdagilar, admin tartibida, 12 tagacha","type":"array","items":{"$ref":"#/components/schemas/StorefrontProductDto"}},"total":{"type":"number","description":"To‘plamdagi sotuvdagi mahsulotlar jami. «Hammasini ko‘rish» — `GET /storefront/products?collectionId=`"}},"required":["id","title","products","total"]};

function validate19(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if(((((data.id === undefined) && (missing0 = "id")) || ((data.title === undefined) && (missing0 = "title"))) || ((data.products === undefined) && (missing0 = "products"))) || ((data.total === undefined) && (missing0 = "total"))){
validate19.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate19.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.title !== undefined){
const _errs3 = errors;
if(typeof data.title !== "string"){
validate19.errors = [{instancePath:instancePath+"/title",schemaPath:"#/properties/title/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.products !== undefined){
let data2 = data.products;
const _errs5 = errors;
if(errors === _errs5){
if(Array.isArray(data2)){
var valid1 = true;
const len0 = data2.length;
for(let i0=0; i0<len0; i0++){
const _errs7 = errors;
if(!(validate11(data2[i0], {instancePath:instancePath+"/products/" + i0,parentData:data2,parentDataProperty:i0,rootData}))){
vErrors = vErrors === null ? validate11.errors : vErrors.concat(validate11.errors);
errors = vErrors.length;
}
var valid1 = _errs7 === errors;
if(!valid1){
break;
}
}
}
else {
validate19.errors = [{instancePath:instancePath+"/products",schemaPath:"#/properties/products/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.total !== undefined){
const _errs8 = errors;
if(!(typeof data.total == "number")){
validate19.errors = [{instancePath:instancePath+"/total",schemaPath:"#/properties/total/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs8 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
else {
validate19.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate19.errors = vErrors;
return errors === 0;
}

export const validateSiteOrderCreatedDto = validate21;
const schema25 = {"type":"object","properties":{"leadId":{"type":"string"},"confirmMode":{"type":"string","enum":["CALL","SMS"],"description":"Haqiqiy usul: SMS so‘ralgan bo‘lsa ham qora ro‘yxat yoki dublikatda — CALL"}},"required":["leadId","confirmMode"]};

function validate21(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if(((data.leadId === undefined) && (missing0 = "leadId")) || ((data.confirmMode === undefined) && (missing0 = "confirmMode"))){
validate21.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.leadId !== undefined){
const _errs1 = errors;
if(typeof data.leadId !== "string"){
validate21.errors = [{instancePath:instancePath+"/leadId",schemaPath:"#/properties/leadId/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.confirmMode !== undefined){
let data1 = data.confirmMode;
const _errs3 = errors;
if(typeof data1 !== "string"){
validate21.errors = [{instancePath:instancePath+"/confirmMode",schemaPath:"#/properties/confirmMode/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
if(!((data1 === "CALL") || (data1 === "SMS"))){
validate21.errors = [{instancePath:instancePath+"/confirmMode",schemaPath:"#/properties/confirmMode/enum",keyword:"enum",params:{allowedValues: schema25.properties.confirmMode.enum},message:"must be equal to one of the allowed values"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
}
}
}
else {
validate21.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate21.errors = vErrors;
return errors === 0;
}

export const validateSiteOrderConfirmedDto = validate22;
const schema26 = {"type":"object","properties":{"status":{"type":"string"}},"required":["status"]};

function validate22(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((data.status === undefined) && (missing0 = "status")){
validate22.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.status !== undefined){
if(typeof data.status !== "string"){
validate22.errors = [{instancePath:instancePath+"/status",schemaPath:"#/properties/status/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
}
}
}
else {
validate22.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate22.errors = vErrors;
return errors === 0;
}

export const validateLeadRegionGroupDto = validate23;
const schema27 = {"type":"object","properties":{"satoCode":{"type":"string"},"name":{"type":"string"},"districts":{"type":"array","items":{"$ref":"#/components/schemas/LeadDistrictOptionDto"}}},"required":["satoCode","name","districts"]};
const schema28 = {"type":"object","properties":{"satoCode":{"type":"string"},"name":{"type":"string"}},"required":["satoCode","name"]};

function validate23(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((data.satoCode === undefined) && (missing0 = "satoCode")) || ((data.name === undefined) && (missing0 = "name"))) || ((data.districts === undefined) && (missing0 = "districts"))){
validate23.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.satoCode !== undefined){
const _errs1 = errors;
if(typeof data.satoCode !== "string"){
validate23.errors = [{instancePath:instancePath+"/satoCode",schemaPath:"#/properties/satoCode/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.name !== undefined){
const _errs3 = errors;
if(typeof data.name !== "string"){
validate23.errors = [{instancePath:instancePath+"/name",schemaPath:"#/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.districts !== undefined){
let data2 = data.districts;
const _errs5 = errors;
if(errors === _errs5){
if(Array.isArray(data2)){
var valid1 = true;
const len0 = data2.length;
for(let i0=0; i0<len0; i0++){
let data3 = data2[i0];
const _errs7 = errors;
const _errs8 = errors;
if(errors === _errs8){
if(data3 && typeof data3 == "object" && !Array.isArray(data3)){
let missing1;
if(((data3.satoCode === undefined) && (missing1 = "satoCode")) || ((data3.name === undefined) && (missing1 = "name"))){
validate23.errors = [{instancePath:instancePath+"/districts/" + i0,schemaPath:"#/components/schemas/LeadDistrictOptionDto/required",keyword:"required",params:{missingProperty: missing1},message:"must have required property '"+missing1+"'"}];
return false;
}
else {
if(data3.satoCode !== undefined){
const _errs10 = errors;
if(typeof data3.satoCode !== "string"){
validate23.errors = [{instancePath:instancePath+"/districts/" + i0+"/satoCode",schemaPath:"#/components/schemas/LeadDistrictOptionDto/properties/satoCode/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid3 = _errs10 === errors;
}
else {
var valid3 = true;
}
if(valid3){
if(data3.name !== undefined){
const _errs12 = errors;
if(typeof data3.name !== "string"){
validate23.errors = [{instancePath:instancePath+"/districts/" + i0+"/name",schemaPath:"#/components/schemas/LeadDistrictOptionDto/properties/name/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid3 = _errs12 === errors;
}
else {
var valid3 = true;
}
}
}
}
else {
validate23.errors = [{instancePath:instancePath+"/districts/" + i0,schemaPath:"#/components/schemas/LeadDistrictOptionDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid1 = _errs7 === errors;
if(!valid1){
break;
}
}
}
else {
validate23.errors = [{instancePath:instancePath+"/districts",schemaPath:"#/properties/districts/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
else {
validate23.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate23.errors = vErrors;
return errors === 0;
}

export const validateOtpSendResultDto = validate24;
const schema29 = {"type":"object","properties":{"expiresIn":{"type":"number","description":"Kod necha soniya amal qiladi"},"delivery":{"type":"string","enum":["SENT","DELAYED"],"description":"DELAYED — SMS provayder javob bermadi, server qayta yuboradi"}},"required":["expiresIn","delivery"]};

function validate24(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if(((data.expiresIn === undefined) && (missing0 = "expiresIn")) || ((data.delivery === undefined) && (missing0 = "delivery"))){
validate24.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.expiresIn !== undefined){
const _errs1 = errors;
if(!(typeof data.expiresIn == "number")){
validate24.errors = [{instancePath:instancePath+"/expiresIn",schemaPath:"#/properties/expiresIn/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.delivery !== undefined){
let data1 = data.delivery;
const _errs3 = errors;
if(typeof data1 !== "string"){
validate24.errors = [{instancePath:instancePath+"/delivery",schemaPath:"#/properties/delivery/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
if(!((data1 === "SENT") || (data1 === "DELAYED"))){
validate24.errors = [{instancePath:instancePath+"/delivery",schemaPath:"#/properties/delivery/enum",keyword:"enum",params:{allowedValues: schema29.properties.delivery.enum},message:"must be equal to one of the allowed values"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
}
}
}
else {
validate24.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate24.errors = vErrors;
return errors === 0;
}

export const validateCustomerOrdersPageDto = validate25;
const schema30 = {"type":"object","properties":{"items":{"type":"array","items":{"$ref":"#/components/schemas/CustomerOrderDto"}},"total":{"type":"number"},"page":{"type":"number"},"limit":{"type":"number"},"totalPages":{"type":"number"}},"required":["items","total","page","limit","totalPages"]};
const schema31 = {"type":"object","properties":{"id":{"type":"string","description":"Ariza raqami — `POST /storefront/orders` javobidagi `leadId` bilan bir xil; `:id` shu"},"orderNumber":{"anyOf":[{"type":"string","description":"Buyurtma raqami (SMS dagi); null — buyurtma hali ochilmagan"},{"type":"null"}]},"createdAt":{"type":"string","format":"date-time"},"status":{"type":"string","enum":["PENDING","CONFIRMED","PREPARING","IN_TRANSIT","DELIVERED","RETURN_REQUESTED","RETURNED","CANCELLED","NO_CONTACT"]},"items":{"type":"array","items":{"$ref":"#/components/schemas/CustomerOrderItemDto"}},"itemsAmount":{"type":"number","description":"Tovarlar jami, so‘m (yetkazishsiz)"},"deliveryFee":{"anyOf":[{"type":"number","description":"Yetkazish, so‘m; null — buyurtma hali ochilmagan"},{"type":"null"}]},"totalAmount":{"anyOf":[{"type":"number","description":"Jami to‘lanadigan summa, so‘m; null — buyurtma hali ochilmagan"},{"type":"null"}]},"parcels":{"description":"Posilkalar (og‘ir buyurtmada ikkita bo‘lishi mumkin); buyurtma ochilmagan bo‘lsa bo‘sh","type":"array","items":{"$ref":"#/components/schemas/CustomerOrderParcelDto"}}},"required":["id","orderNumber","createdAt","status","items","itemsAmount","deliveryFee","totalAmount","parcels"]};
const schema32 = {"type":"object","properties":{"productId":{"type":"string"},"name":{"anyOf":[{"type":"string","description":"null — nom hozir olinmadi (faqat `orderNumber` null bo‘lganda)"},{"type":"null"}]},"quantity":{"type":"number"},"unitPrice":{"type":"number","description":"Bir dona narxi, so‘m"},"lineTotal":{"type":"number"}},"required":["productId","name","quantity","unitPrice","lineTotal"]};
const schema33 = {"type":"object","properties":{"trackingNumber":{"anyOf":[{"type":"string","description":"Elchi trek raqami (SMS dagi bilan bir xil); null — posilka hali ochilmagan"},{"type":"null"}]},"trackingUrl":{"anyOf":[{"type":"string"},{"type":"null"}]}},"required":["trackingNumber","trackingUrl"]};

function validate26(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((((((((data.id === undefined) && (missing0 = "id")) || ((data.orderNumber === undefined) && (missing0 = "orderNumber"))) || ((data.createdAt === undefined) && (missing0 = "createdAt"))) || ((data.status === undefined) && (missing0 = "status"))) || ((data.items === undefined) && (missing0 = "items"))) || ((data.itemsAmount === undefined) && (missing0 = "itemsAmount"))) || ((data.deliveryFee === undefined) && (missing0 = "deliveryFee"))) || ((data.totalAmount === undefined) && (missing0 = "totalAmount"))) || ((data.parcels === undefined) && (missing0 = "parcels"))){
validate26.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate26.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.orderNumber !== undefined){
let data1 = data.orderNumber;
const _errs3 = errors;
const _errs4 = errors;
let valid1 = false;
const _errs5 = errors;
if(typeof data1 !== "string"){
const err0 = {instancePath:instancePath+"/orderNumber",schemaPath:"#/properties/orderNumber/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
var _valid0 = _errs5 === errors;
valid1 = valid1 || _valid0;
if(!valid1){
const _errs7 = errors;
if(data1 !== null){
const err1 = {instancePath:instancePath+"/orderNumber",schemaPath:"#/properties/orderNumber/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
var _valid0 = _errs7 === errors;
valid1 = valid1 || _valid0;
}
if(!valid1){
const err2 = {instancePath:instancePath+"/orderNumber",schemaPath:"#/properties/orderNumber/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
validate26.errors = vErrors;
return false;
}
else {
errors = _errs4;
if(vErrors !== null){
if(_errs4){
vErrors.length = _errs4;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.createdAt !== undefined){
const _errs9 = errors;
if(errors === _errs9){
if(errors === _errs9){
if(!(typeof data.createdAt === "string")){
validate26.errors = [{instancePath:instancePath+"/createdAt",schemaPath:"#/properties/createdAt/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
}
}
var valid0 = _errs9 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.status !== undefined){
let data3 = data.status;
const _errs11 = errors;
if(typeof data3 !== "string"){
validate26.errors = [{instancePath:instancePath+"/status",schemaPath:"#/properties/status/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
if(!(((((((((data3 === "PENDING") || (data3 === "CONFIRMED")) || (data3 === "PREPARING")) || (data3 === "IN_TRANSIT")) || (data3 === "DELIVERED")) || (data3 === "RETURN_REQUESTED")) || (data3 === "RETURNED")) || (data3 === "CANCELLED")) || (data3 === "NO_CONTACT"))){
validate26.errors = [{instancePath:instancePath+"/status",schemaPath:"#/properties/status/enum",keyword:"enum",params:{allowedValues: schema31.properties.status.enum},message:"must be equal to one of the allowed values"}];
return false;
}
var valid0 = _errs11 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.items !== undefined){
let data4 = data.items;
const _errs13 = errors;
if(errors === _errs13){
if(Array.isArray(data4)){
var valid2 = true;
const len0 = data4.length;
for(let i0=0; i0<len0; i0++){
let data5 = data4[i0];
const _errs15 = errors;
const _errs16 = errors;
if(errors === _errs16){
if(data5 && typeof data5 == "object" && !Array.isArray(data5)){
let missing1;
if((((((data5.productId === undefined) && (missing1 = "productId")) || ((data5.name === undefined) && (missing1 = "name"))) || ((data5.quantity === undefined) && (missing1 = "quantity"))) || ((data5.unitPrice === undefined) && (missing1 = "unitPrice"))) || ((data5.lineTotal === undefined) && (missing1 = "lineTotal"))){
validate26.errors = [{instancePath:instancePath+"/items/" + i0,schemaPath:"#/components/schemas/CustomerOrderItemDto/required",keyword:"required",params:{missingProperty: missing1},message:"must have required property '"+missing1+"'"}];
return false;
}
else {
if(data5.productId !== undefined){
const _errs18 = errors;
if(typeof data5.productId !== "string"){
validate26.errors = [{instancePath:instancePath+"/items/" + i0+"/productId",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/productId/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid4 = _errs18 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.name !== undefined){
let data7 = data5.name;
const _errs20 = errors;
const _errs21 = errors;
let valid5 = false;
const _errs22 = errors;
if(typeof data7 !== "string"){
const err3 = {instancePath:instancePath+"/items/" + i0+"/name",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/name/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
var _valid1 = _errs22 === errors;
valid5 = valid5 || _valid1;
if(!valid5){
const _errs24 = errors;
if(data7 !== null){
const err4 = {instancePath:instancePath+"/items/" + i0+"/name",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/name/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
var _valid1 = _errs24 === errors;
valid5 = valid5 || _valid1;
}
if(!valid5){
const err5 = {instancePath:instancePath+"/items/" + i0+"/name",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/name/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
validate26.errors = vErrors;
return false;
}
else {
errors = _errs21;
if(vErrors !== null){
if(_errs21){
vErrors.length = _errs21;
}
else {
vErrors = null;
}
}
}
var valid4 = _errs20 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.quantity !== undefined){
const _errs26 = errors;
if(!(typeof data5.quantity == "number")){
validate26.errors = [{instancePath:instancePath+"/items/" + i0+"/quantity",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/quantity/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid4 = _errs26 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.unitPrice !== undefined){
const _errs28 = errors;
if(!(typeof data5.unitPrice == "number")){
validate26.errors = [{instancePath:instancePath+"/items/" + i0+"/unitPrice",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/unitPrice/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid4 = _errs28 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.lineTotal !== undefined){
const _errs30 = errors;
if(!(typeof data5.lineTotal == "number")){
validate26.errors = [{instancePath:instancePath+"/items/" + i0+"/lineTotal",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/lineTotal/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid4 = _errs30 === errors;
}
else {
var valid4 = true;
}
}
}
}
}
}
}
else {
validate26.errors = [{instancePath:instancePath+"/items/" + i0,schemaPath:"#/components/schemas/CustomerOrderItemDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid2 = _errs15 === errors;
if(!valid2){
break;
}
}
}
else {
validate26.errors = [{instancePath:instancePath+"/items",schemaPath:"#/properties/items/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs13 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.itemsAmount !== undefined){
const _errs32 = errors;
if(!(typeof data.itemsAmount == "number")){
validate26.errors = [{instancePath:instancePath+"/itemsAmount",schemaPath:"#/properties/itemsAmount/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs32 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.deliveryFee !== undefined){
let data12 = data.deliveryFee;
const _errs34 = errors;
const _errs35 = errors;
let valid6 = false;
const _errs36 = errors;
if(!(typeof data12 == "number")){
const err6 = {instancePath:instancePath+"/deliveryFee",schemaPath:"#/properties/deliveryFee/anyOf/0/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
var _valid2 = _errs36 === errors;
valid6 = valid6 || _valid2;
if(!valid6){
const _errs38 = errors;
if(data12 !== null){
const err7 = {instancePath:instancePath+"/deliveryFee",schemaPath:"#/properties/deliveryFee/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
var _valid2 = _errs38 === errors;
valid6 = valid6 || _valid2;
}
if(!valid6){
const err8 = {instancePath:instancePath+"/deliveryFee",schemaPath:"#/properties/deliveryFee/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
validate26.errors = vErrors;
return false;
}
else {
errors = _errs35;
if(vErrors !== null){
if(_errs35){
vErrors.length = _errs35;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs34 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.totalAmount !== undefined){
let data13 = data.totalAmount;
const _errs40 = errors;
const _errs41 = errors;
let valid7 = false;
const _errs42 = errors;
if(!(typeof data13 == "number")){
const err9 = {instancePath:instancePath+"/totalAmount",schemaPath:"#/properties/totalAmount/anyOf/0/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
var _valid3 = _errs42 === errors;
valid7 = valid7 || _valid3;
if(!valid7){
const _errs44 = errors;
if(data13 !== null){
const err10 = {instancePath:instancePath+"/totalAmount",schemaPath:"#/properties/totalAmount/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
var _valid3 = _errs44 === errors;
valid7 = valid7 || _valid3;
}
if(!valid7){
const err11 = {instancePath:instancePath+"/totalAmount",schemaPath:"#/properties/totalAmount/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
validate26.errors = vErrors;
return false;
}
else {
errors = _errs41;
if(vErrors !== null){
if(_errs41){
vErrors.length = _errs41;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs40 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.parcels !== undefined){
let data14 = data.parcels;
const _errs46 = errors;
if(errors === _errs46){
if(Array.isArray(data14)){
var valid8 = true;
const len1 = data14.length;
for(let i1=0; i1<len1; i1++){
let data15 = data14[i1];
const _errs48 = errors;
const _errs49 = errors;
if(errors === _errs49){
if(data15 && typeof data15 == "object" && !Array.isArray(data15)){
let missing2;
if(((data15.trackingNumber === undefined) && (missing2 = "trackingNumber")) || ((data15.trackingUrl === undefined) && (missing2 = "trackingUrl"))){
validate26.errors = [{instancePath:instancePath+"/parcels/" + i1,schemaPath:"#/components/schemas/CustomerOrderParcelDto/required",keyword:"required",params:{missingProperty: missing2},message:"must have required property '"+missing2+"'"}];
return false;
}
else {
if(data15.trackingNumber !== undefined){
let data16 = data15.trackingNumber;
const _errs51 = errors;
const _errs52 = errors;
let valid11 = false;
const _errs53 = errors;
if(typeof data16 !== "string"){
const err12 = {instancePath:instancePath+"/parcels/" + i1+"/trackingNumber",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingNumber/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err12];
}
else {
vErrors.push(err12);
}
errors++;
}
var _valid4 = _errs53 === errors;
valid11 = valid11 || _valid4;
if(!valid11){
const _errs55 = errors;
if(data16 !== null){
const err13 = {instancePath:instancePath+"/parcels/" + i1+"/trackingNumber",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingNumber/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err13];
}
else {
vErrors.push(err13);
}
errors++;
}
var _valid4 = _errs55 === errors;
valid11 = valid11 || _valid4;
}
if(!valid11){
const err14 = {instancePath:instancePath+"/parcels/" + i1+"/trackingNumber",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingNumber/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err14];
}
else {
vErrors.push(err14);
}
errors++;
validate26.errors = vErrors;
return false;
}
else {
errors = _errs52;
if(vErrors !== null){
if(_errs52){
vErrors.length = _errs52;
}
else {
vErrors = null;
}
}
}
var valid10 = _errs51 === errors;
}
else {
var valid10 = true;
}
if(valid10){
if(data15.trackingUrl !== undefined){
let data17 = data15.trackingUrl;
const _errs57 = errors;
const _errs58 = errors;
let valid12 = false;
const _errs59 = errors;
if(typeof data17 !== "string"){
const err15 = {instancePath:instancePath+"/parcels/" + i1+"/trackingUrl",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingUrl/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err15];
}
else {
vErrors.push(err15);
}
errors++;
}
var _valid5 = _errs59 === errors;
valid12 = valid12 || _valid5;
if(!valid12){
const _errs61 = errors;
if(data17 !== null){
const err16 = {instancePath:instancePath+"/parcels/" + i1+"/trackingUrl",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingUrl/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err16];
}
else {
vErrors.push(err16);
}
errors++;
}
var _valid5 = _errs61 === errors;
valid12 = valid12 || _valid5;
}
if(!valid12){
const err17 = {instancePath:instancePath+"/parcels/" + i1+"/trackingUrl",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingUrl/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err17];
}
else {
vErrors.push(err17);
}
errors++;
validate26.errors = vErrors;
return false;
}
else {
errors = _errs58;
if(vErrors !== null){
if(_errs58){
vErrors.length = _errs58;
}
else {
vErrors = null;
}
}
}
var valid10 = _errs57 === errors;
}
else {
var valid10 = true;
}
}
}
}
else {
validate26.errors = [{instancePath:instancePath+"/parcels/" + i1,schemaPath:"#/components/schemas/CustomerOrderParcelDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid8 = _errs48 === errors;
if(!valid8){
break;
}
}
}
else {
validate26.errors = [{instancePath:instancePath+"/parcels",schemaPath:"#/properties/parcels/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs46 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
}
}
}
}
else {
validate26.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate26.errors = vErrors;
return errors === 0;
}


function validate25(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((((data.items === undefined) && (missing0 = "items")) || ((data.total === undefined) && (missing0 = "total"))) || ((data.page === undefined) && (missing0 = "page"))) || ((data.limit === undefined) && (missing0 = "limit"))) || ((data.totalPages === undefined) && (missing0 = "totalPages"))){
validate25.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.items !== undefined){
let data0 = data.items;
const _errs1 = errors;
if(errors === _errs1){
if(Array.isArray(data0)){
var valid1 = true;
const len0 = data0.length;
for(let i0=0; i0<len0; i0++){
const _errs3 = errors;
if(!(validate26(data0[i0], {instancePath:instancePath+"/items/" + i0,parentData:data0,parentDataProperty:i0,rootData}))){
vErrors = vErrors === null ? validate26.errors : vErrors.concat(validate26.errors);
errors = vErrors.length;
}
var valid1 = _errs3 === errors;
if(!valid1){
break;
}
}
}
else {
validate25.errors = [{instancePath:instancePath+"/items",schemaPath:"#/properties/items/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.total !== undefined){
const _errs4 = errors;
if(!(typeof data.total == "number")){
validate25.errors = [{instancePath:instancePath+"/total",schemaPath:"#/properties/total/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs4 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.page !== undefined){
const _errs6 = errors;
if(!(typeof data.page == "number")){
validate25.errors = [{instancePath:instancePath+"/page",schemaPath:"#/properties/page/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs6 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.limit !== undefined){
const _errs8 = errors;
if(!(typeof data.limit == "number")){
validate25.errors = [{instancePath:instancePath+"/limit",schemaPath:"#/properties/limit/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs8 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.totalPages !== undefined){
const _errs10 = errors;
if(!(typeof data.totalPages == "number")){
validate25.errors = [{instancePath:instancePath+"/totalPages",schemaPath:"#/properties/totalPages/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs10 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
else {
validate25.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate25.errors = vErrors;
return errors === 0;
}

export const validateCustomerOrderDto = validate28;

function validate28(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((((((((data.id === undefined) && (missing0 = "id")) || ((data.orderNumber === undefined) && (missing0 = "orderNumber"))) || ((data.createdAt === undefined) && (missing0 = "createdAt"))) || ((data.status === undefined) && (missing0 = "status"))) || ((data.items === undefined) && (missing0 = "items"))) || ((data.itemsAmount === undefined) && (missing0 = "itemsAmount"))) || ((data.deliveryFee === undefined) && (missing0 = "deliveryFee"))) || ((data.totalAmount === undefined) && (missing0 = "totalAmount"))) || ((data.parcels === undefined) && (missing0 = "parcels"))){
validate28.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate28.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.orderNumber !== undefined){
let data1 = data.orderNumber;
const _errs3 = errors;
const _errs4 = errors;
let valid1 = false;
const _errs5 = errors;
if(typeof data1 !== "string"){
const err0 = {instancePath:instancePath+"/orderNumber",schemaPath:"#/properties/orderNumber/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err0];
}
else {
vErrors.push(err0);
}
errors++;
}
var _valid0 = _errs5 === errors;
valid1 = valid1 || _valid0;
if(!valid1){
const _errs7 = errors;
if(data1 !== null){
const err1 = {instancePath:instancePath+"/orderNumber",schemaPath:"#/properties/orderNumber/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err1];
}
else {
vErrors.push(err1);
}
errors++;
}
var _valid0 = _errs7 === errors;
valid1 = valid1 || _valid0;
}
if(!valid1){
const err2 = {instancePath:instancePath+"/orderNumber",schemaPath:"#/properties/orderNumber/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err2];
}
else {
vErrors.push(err2);
}
errors++;
validate28.errors = vErrors;
return false;
}
else {
errors = _errs4;
if(vErrors !== null){
if(_errs4){
vErrors.length = _errs4;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.createdAt !== undefined){
const _errs9 = errors;
if(errors === _errs9){
if(errors === _errs9){
if(!(typeof data.createdAt === "string")){
validate28.errors = [{instancePath:instancePath+"/createdAt",schemaPath:"#/properties/createdAt/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
}
}
var valid0 = _errs9 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.status !== undefined){
let data3 = data.status;
const _errs11 = errors;
if(typeof data3 !== "string"){
validate28.errors = [{instancePath:instancePath+"/status",schemaPath:"#/properties/status/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
if(!(((((((((data3 === "PENDING") || (data3 === "CONFIRMED")) || (data3 === "PREPARING")) || (data3 === "IN_TRANSIT")) || (data3 === "DELIVERED")) || (data3 === "RETURN_REQUESTED")) || (data3 === "RETURNED")) || (data3 === "CANCELLED")) || (data3 === "NO_CONTACT"))){
validate28.errors = [{instancePath:instancePath+"/status",schemaPath:"#/properties/status/enum",keyword:"enum",params:{allowedValues: schema31.properties.status.enum},message:"must be equal to one of the allowed values"}];
return false;
}
var valid0 = _errs11 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.items !== undefined){
let data4 = data.items;
const _errs13 = errors;
if(errors === _errs13){
if(Array.isArray(data4)){
var valid2 = true;
const len0 = data4.length;
for(let i0=0; i0<len0; i0++){
let data5 = data4[i0];
const _errs15 = errors;
const _errs16 = errors;
if(errors === _errs16){
if(data5 && typeof data5 == "object" && !Array.isArray(data5)){
let missing1;
if((((((data5.productId === undefined) && (missing1 = "productId")) || ((data5.name === undefined) && (missing1 = "name"))) || ((data5.quantity === undefined) && (missing1 = "quantity"))) || ((data5.unitPrice === undefined) && (missing1 = "unitPrice"))) || ((data5.lineTotal === undefined) && (missing1 = "lineTotal"))){
validate28.errors = [{instancePath:instancePath+"/items/" + i0,schemaPath:"#/components/schemas/CustomerOrderItemDto/required",keyword:"required",params:{missingProperty: missing1},message:"must have required property '"+missing1+"'"}];
return false;
}
else {
if(data5.productId !== undefined){
const _errs18 = errors;
if(typeof data5.productId !== "string"){
validate28.errors = [{instancePath:instancePath+"/items/" + i0+"/productId",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/productId/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid4 = _errs18 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.name !== undefined){
let data7 = data5.name;
const _errs20 = errors;
const _errs21 = errors;
let valid5 = false;
const _errs22 = errors;
if(typeof data7 !== "string"){
const err3 = {instancePath:instancePath+"/items/" + i0+"/name",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/name/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err3];
}
else {
vErrors.push(err3);
}
errors++;
}
var _valid1 = _errs22 === errors;
valid5 = valid5 || _valid1;
if(!valid5){
const _errs24 = errors;
if(data7 !== null){
const err4 = {instancePath:instancePath+"/items/" + i0+"/name",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/name/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err4];
}
else {
vErrors.push(err4);
}
errors++;
}
var _valid1 = _errs24 === errors;
valid5 = valid5 || _valid1;
}
if(!valid5){
const err5 = {instancePath:instancePath+"/items/" + i0+"/name",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/name/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err5];
}
else {
vErrors.push(err5);
}
errors++;
validate28.errors = vErrors;
return false;
}
else {
errors = _errs21;
if(vErrors !== null){
if(_errs21){
vErrors.length = _errs21;
}
else {
vErrors = null;
}
}
}
var valid4 = _errs20 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.quantity !== undefined){
const _errs26 = errors;
if(!(typeof data5.quantity == "number")){
validate28.errors = [{instancePath:instancePath+"/items/" + i0+"/quantity",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/quantity/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid4 = _errs26 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.unitPrice !== undefined){
const _errs28 = errors;
if(!(typeof data5.unitPrice == "number")){
validate28.errors = [{instancePath:instancePath+"/items/" + i0+"/unitPrice",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/unitPrice/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid4 = _errs28 === errors;
}
else {
var valid4 = true;
}
if(valid4){
if(data5.lineTotal !== undefined){
const _errs30 = errors;
if(!(typeof data5.lineTotal == "number")){
validate28.errors = [{instancePath:instancePath+"/items/" + i0+"/lineTotal",schemaPath:"#/components/schemas/CustomerOrderItemDto/properties/lineTotal/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid4 = _errs30 === errors;
}
else {
var valid4 = true;
}
}
}
}
}
}
}
else {
validate28.errors = [{instancePath:instancePath+"/items/" + i0,schemaPath:"#/components/schemas/CustomerOrderItemDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid2 = _errs15 === errors;
if(!valid2){
break;
}
}
}
else {
validate28.errors = [{instancePath:instancePath+"/items",schemaPath:"#/properties/items/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs13 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.itemsAmount !== undefined){
const _errs32 = errors;
if(!(typeof data.itemsAmount == "number")){
validate28.errors = [{instancePath:instancePath+"/itemsAmount",schemaPath:"#/properties/itemsAmount/type",keyword:"type",params:{type: "number"},message:"must be number"}];
return false;
}
var valid0 = _errs32 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.deliveryFee !== undefined){
let data12 = data.deliveryFee;
const _errs34 = errors;
const _errs35 = errors;
let valid6 = false;
const _errs36 = errors;
if(!(typeof data12 == "number")){
const err6 = {instancePath:instancePath+"/deliveryFee",schemaPath:"#/properties/deliveryFee/anyOf/0/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err6];
}
else {
vErrors.push(err6);
}
errors++;
}
var _valid2 = _errs36 === errors;
valid6 = valid6 || _valid2;
if(!valid6){
const _errs38 = errors;
if(data12 !== null){
const err7 = {instancePath:instancePath+"/deliveryFee",schemaPath:"#/properties/deliveryFee/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err7];
}
else {
vErrors.push(err7);
}
errors++;
}
var _valid2 = _errs38 === errors;
valid6 = valid6 || _valid2;
}
if(!valid6){
const err8 = {instancePath:instancePath+"/deliveryFee",schemaPath:"#/properties/deliveryFee/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err8];
}
else {
vErrors.push(err8);
}
errors++;
validate28.errors = vErrors;
return false;
}
else {
errors = _errs35;
if(vErrors !== null){
if(_errs35){
vErrors.length = _errs35;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs34 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.totalAmount !== undefined){
let data13 = data.totalAmount;
const _errs40 = errors;
const _errs41 = errors;
let valid7 = false;
const _errs42 = errors;
if(!(typeof data13 == "number")){
const err9 = {instancePath:instancePath+"/totalAmount",schemaPath:"#/properties/totalAmount/anyOf/0/type",keyword:"type",params:{type: "number"},message:"must be number"};
if(vErrors === null){
vErrors = [err9];
}
else {
vErrors.push(err9);
}
errors++;
}
var _valid3 = _errs42 === errors;
valid7 = valid7 || _valid3;
if(!valid7){
const _errs44 = errors;
if(data13 !== null){
const err10 = {instancePath:instancePath+"/totalAmount",schemaPath:"#/properties/totalAmount/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err10];
}
else {
vErrors.push(err10);
}
errors++;
}
var _valid3 = _errs44 === errors;
valid7 = valid7 || _valid3;
}
if(!valid7){
const err11 = {instancePath:instancePath+"/totalAmount",schemaPath:"#/properties/totalAmount/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err11];
}
else {
vErrors.push(err11);
}
errors++;
validate28.errors = vErrors;
return false;
}
else {
errors = _errs41;
if(vErrors !== null){
if(_errs41){
vErrors.length = _errs41;
}
else {
vErrors = null;
}
}
}
var valid0 = _errs40 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.parcels !== undefined){
let data14 = data.parcels;
const _errs46 = errors;
if(errors === _errs46){
if(Array.isArray(data14)){
var valid8 = true;
const len1 = data14.length;
for(let i1=0; i1<len1; i1++){
let data15 = data14[i1];
const _errs48 = errors;
const _errs49 = errors;
if(errors === _errs49){
if(data15 && typeof data15 == "object" && !Array.isArray(data15)){
let missing2;
if(((data15.trackingNumber === undefined) && (missing2 = "trackingNumber")) || ((data15.trackingUrl === undefined) && (missing2 = "trackingUrl"))){
validate28.errors = [{instancePath:instancePath+"/parcels/" + i1,schemaPath:"#/components/schemas/CustomerOrderParcelDto/required",keyword:"required",params:{missingProperty: missing2},message:"must have required property '"+missing2+"'"}];
return false;
}
else {
if(data15.trackingNumber !== undefined){
let data16 = data15.trackingNumber;
const _errs51 = errors;
const _errs52 = errors;
let valid11 = false;
const _errs53 = errors;
if(typeof data16 !== "string"){
const err12 = {instancePath:instancePath+"/parcels/" + i1+"/trackingNumber",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingNumber/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err12];
}
else {
vErrors.push(err12);
}
errors++;
}
var _valid4 = _errs53 === errors;
valid11 = valid11 || _valid4;
if(!valid11){
const _errs55 = errors;
if(data16 !== null){
const err13 = {instancePath:instancePath+"/parcels/" + i1+"/trackingNumber",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingNumber/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err13];
}
else {
vErrors.push(err13);
}
errors++;
}
var _valid4 = _errs55 === errors;
valid11 = valid11 || _valid4;
}
if(!valid11){
const err14 = {instancePath:instancePath+"/parcels/" + i1+"/trackingNumber",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingNumber/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err14];
}
else {
vErrors.push(err14);
}
errors++;
validate28.errors = vErrors;
return false;
}
else {
errors = _errs52;
if(vErrors !== null){
if(_errs52){
vErrors.length = _errs52;
}
else {
vErrors = null;
}
}
}
var valid10 = _errs51 === errors;
}
else {
var valid10 = true;
}
if(valid10){
if(data15.trackingUrl !== undefined){
let data17 = data15.trackingUrl;
const _errs57 = errors;
const _errs58 = errors;
let valid12 = false;
const _errs59 = errors;
if(typeof data17 !== "string"){
const err15 = {instancePath:instancePath+"/parcels/" + i1+"/trackingUrl",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingUrl/anyOf/0/type",keyword:"type",params:{type: "string"},message:"must be string"};
if(vErrors === null){
vErrors = [err15];
}
else {
vErrors.push(err15);
}
errors++;
}
var _valid5 = _errs59 === errors;
valid12 = valid12 || _valid5;
if(!valid12){
const _errs61 = errors;
if(data17 !== null){
const err16 = {instancePath:instancePath+"/parcels/" + i1+"/trackingUrl",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingUrl/anyOf/1/type",keyword:"type",params:{type: "null"},message:"must be null"};
if(vErrors === null){
vErrors = [err16];
}
else {
vErrors.push(err16);
}
errors++;
}
var _valid5 = _errs61 === errors;
valid12 = valid12 || _valid5;
}
if(!valid12){
const err17 = {instancePath:instancePath+"/parcels/" + i1+"/trackingUrl",schemaPath:"#/components/schemas/CustomerOrderParcelDto/properties/trackingUrl/anyOf",keyword:"anyOf",params:{},message:"must match a schema in anyOf"};
if(vErrors === null){
vErrors = [err17];
}
else {
vErrors.push(err17);
}
errors++;
validate28.errors = vErrors;
return false;
}
else {
errors = _errs58;
if(vErrors !== null){
if(_errs58){
vErrors.length = _errs58;
}
else {
vErrors = null;
}
}
}
var valid10 = _errs57 === errors;
}
else {
var valid10 = true;
}
}
}
}
else {
validate28.errors = [{instancePath:instancePath+"/parcels/" + i1,schemaPath:"#/components/schemas/CustomerOrderParcelDto/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
var valid8 = _errs48 === errors;
if(!valid8){
break;
}
}
}
else {
validate28.errors = [{instancePath:instancePath+"/parcels",schemaPath:"#/properties/parcels/type",keyword:"type",params:{type: "array"},message:"must be array"}];
return false;
}
}
var valid0 = _errs46 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
}
}
}
}
}
}
else {
validate28.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate28.errors = vErrors;
return errors === 0;
}

export const validateCustomerOrderRepeatedDto = validate29;
const schema37 = {"type":"object","properties":{"id":{"type":"string","description":"Ariza raqami — `GET /customer/orders/:id` uchun"},"confirmMode":{"type":"string","enum":["CALL","SMS"],"description":"Haqiqiy tasdiqlash usuli (BE-34 qoidalari)"},"merged":{"type":"boolean","description":"true — ochiq ariza yoki buyurtma bor: yangisi ochilmadi, `id` — o‘shaniki; yuborilgan `contact` unga qo‘llanmaydi"}},"required":["id","confirmMode","merged"]};

function validate29(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((data.id === undefined) && (missing0 = "id")) || ((data.confirmMode === undefined) && (missing0 = "confirmMode"))) || ((data.merged === undefined) && (missing0 = "merged"))){
validate29.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.id !== undefined){
const _errs1 = errors;
if(typeof data.id !== "string"){
validate29.errors = [{instancePath:instancePath+"/id",schemaPath:"#/properties/id/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.confirmMode !== undefined){
let data1 = data.confirmMode;
const _errs3 = errors;
if(typeof data1 !== "string"){
validate29.errors = [{instancePath:instancePath+"/confirmMode",schemaPath:"#/properties/confirmMode/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
if(!((data1 === "CALL") || (data1 === "SMS"))){
validate29.errors = [{instancePath:instancePath+"/confirmMode",schemaPath:"#/properties/confirmMode/enum",keyword:"enum",params:{allowedValues: schema37.properties.confirmMode.enum},message:"must be equal to one of the allowed values"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.merged !== undefined){
const _errs5 = errors;
if(typeof data.merged !== "boolean"){
validate29.errors = [{instancePath:instancePath+"/merged",schemaPath:"#/properties/merged/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
else {
validate29.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate29.errors = vErrors;
return errors === 0;
}

export const validateMarketingConsentTextDto = validate30;
const schema38 = {"type":"object","properties":{"version":{"type":"string"},"text":{"type":"string","description":"Formada katakcha yonida ko‘rsatiladigan matn"},"provisional":{"type":"boolean","description":"true — vaqtinchalik matn (yurist matni EQ-29 kelguncha) [taklif]"}},"required":["version","text","provisional"]};

function validate30(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((data.version === undefined) && (missing0 = "version")) || ((data.text === undefined) && (missing0 = "text"))) || ((data.provisional === undefined) && (missing0 = "provisional"))){
validate30.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.version !== undefined){
const _errs1 = errors;
if(typeof data.version !== "string"){
validate30.errors = [{instancePath:instancePath+"/version",schemaPath:"#/properties/version/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.text !== undefined){
const _errs3 = errors;
if(typeof data.text !== "string"){
validate30.errors = [{instancePath:instancePath+"/text",schemaPath:"#/properties/text/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.provisional !== undefined){
const _errs5 = errors;
if(typeof data.provisional !== "boolean"){
validate30.errors = [{instancePath:instancePath+"/provisional",schemaPath:"#/properties/provisional/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
else {
validate30.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate30.errors = vErrors;
return errors === 0;
}

export const validateMarketingUnsubscribeInfoDto = validate31;
const schema39 = {"type":"object","properties":{"phoneMasked":{"type":"string","description":"Niqoblangan raqam — mijoz o‘z raqamini taniydi"},"subscribed":{"type":"boolean","description":"Hozir reklama SMS olishga roziligi bormi"}},"required":["phoneMasked","subscribed"]};

function validate31(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if(((data.phoneMasked === undefined) && (missing0 = "phoneMasked")) || ((data.subscribed === undefined) && (missing0 = "subscribed"))){
validate31.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.phoneMasked !== undefined){
const _errs1 = errors;
if(typeof data.phoneMasked !== "string"){
validate31.errors = [{instancePath:instancePath+"/phoneMasked",schemaPath:"#/properties/phoneMasked/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.subscribed !== undefined){
const _errs3 = errors;
if(typeof data.subscribed !== "boolean"){
validate31.errors = [{instancePath:instancePath+"/subscribed",schemaPath:"#/properties/subscribed/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
}
}
}
else {
validate31.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate31.errors = vErrors;
return errors === 0;
}

export const validateMarketingUnsubscribeResultDto = validate32;
const schema40 = {"type":"object","properties":{"phoneMasked":{"type":"string","description":"Niqoblangan raqam — mijoz o‘z raqamini taniydi"},"subscribed":{"type":"boolean","description":"Hozir reklama SMS olishga roziligi bormi"},"alreadyUnsubscribed":{"type":"boolean","description":"true — avval chiqqan edi (takror bosish xavfsiz)"}},"required":["phoneMasked","subscribed","alreadyUnsubscribed"]};

function validate32(data, {instancePath="", parentData, parentDataProperty, rootData=data}={}){
let vErrors = null;
let errors = 0;
if(errors === 0){
if(data && typeof data == "object" && !Array.isArray(data)){
let missing0;
if((((data.phoneMasked === undefined) && (missing0 = "phoneMasked")) || ((data.subscribed === undefined) && (missing0 = "subscribed"))) || ((data.alreadyUnsubscribed === undefined) && (missing0 = "alreadyUnsubscribed"))){
validate32.errors = [{instancePath,schemaPath:"#/required",keyword:"required",params:{missingProperty: missing0},message:"must have required property '"+missing0+"'"}];
return false;
}
else {
if(data.phoneMasked !== undefined){
const _errs1 = errors;
if(typeof data.phoneMasked !== "string"){
validate32.errors = [{instancePath:instancePath+"/phoneMasked",schemaPath:"#/properties/phoneMasked/type",keyword:"type",params:{type: "string"},message:"must be string"}];
return false;
}
var valid0 = _errs1 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.subscribed !== undefined){
const _errs3 = errors;
if(typeof data.subscribed !== "boolean"){
validate32.errors = [{instancePath:instancePath+"/subscribed",schemaPath:"#/properties/subscribed/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs3 === errors;
}
else {
var valid0 = true;
}
if(valid0){
if(data.alreadyUnsubscribed !== undefined){
const _errs5 = errors;
if(typeof data.alreadyUnsubscribed !== "boolean"){
validate32.errors = [{instancePath:instancePath+"/alreadyUnsubscribed",schemaPath:"#/properties/alreadyUnsubscribed/type",keyword:"type",params:{type: "boolean"},message:"must be boolean"}];
return false;
}
var valid0 = _errs5 === errors;
}
else {
var valid0 = true;
}
}
}
}
}
else {
validate32.errors = [{instancePath,schemaPath:"#/type",keyword:"type",params:{type: "object"},message:"must be object"}];
return false;
}
}
validate32.errors = vErrors;
return errors === 0;
}
