<script setup>
// Default VitePress layout, with the Kodlab header pieces placed in its navbar slots.
import DefaultTheme from 'vitepress/theme'
import SiteBrand from './components/SiteBrand.vue'
import HeaderNav from './components/HeaderNav.vue'
import HeaderActions from './components/HeaderActions.vue'
import LessonHud from './components/LessonHud.vue'
import LessonJourney from './components/LessonJourney.vue'
import LessonEnd from './components/LessonEnd.vue'
const { Layout } = DefaultTheme
</script>

<template>
  <Layout>
    <template #nav-bar-title-before><SiteBrand /></template>
    <template #nav-bar-content-before><HeaderNav class="k-center-nav" /></template>
    <template #nav-bar-content-after><HeaderActions /></template>
    <template #nav-screen-content-before><HeaderNav screen /></template>
    <template #doc-before><LessonJourney /></template>
    <template #doc-footer-before><LessonEnd /></template>
    <template #layout-bottom><LessonHud /></template>
  </Layout>
</template>
