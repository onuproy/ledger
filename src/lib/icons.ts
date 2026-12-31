import {
  Apple, Armchair, Baby, Bandage, Banknote, Bath, Beer, Bike, BookOpen, Briefcase, Brush, Building2,
  Bus, CakeSlice, Camera, Car, Carrot, ChartColumn, Clapperboard, ClipboardList, Clover, Coins,
  CreditCard, Croissant, CupSoda, Drama, Droplets, Dumbbell, Fish, Flame, Flower2, Footprints, Fuel,
  Gamepad2, Gem, Gift, Globe, GraduationCap, Guitar, Hammer, HandHeart, Handshake, Heart, HeartPulse,
  Hospital, House, KeyRound, Landmark, Laptop, Lightbulb, Mail, Monitor, Moon, Music, Package,
  Palette, PartyPopper, PawPrint, PenLine, Phone, PiggyBank, Pizza, Plane, Repeat, Sailboat, Salad,
  Ship, Shirt, ShoppingBag, ShoppingBasket, ShoppingCart, Smartphone, Sofa, Soup, Sparkles, Sprout,
  Star, Stethoscope, Sun, Target, Tent, TrainFront, TreePalm, TrendingDown, TrendingUp, Trophy,
  Users, Utensils, Wallet, Waves, Wheat, Wrench, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

// Icons are saved as emoji. These are the line icons drawn in their place.
const ICONS: Record<string, LucideIcon> = {
  '🍔': Utensils, '🍕': Pizza, '🍜': Soup, '🍣': Fish, '🥗': Salad, '🍱': Utensils, '🥐': Croissant,
  '🧃': CupSoda, '🍺': Beer, '🧁': CakeSlice, '🚗': Car, '🚌': Bus, '🚆': TrainFront, '✈': Plane,
  '🚲': Bike, '🛵': Bike, '🚕': Car, '⛽': Fuel, '🚢': Ship, '🛺': Car, '🛍': ShoppingBag,
  '👗': Shirt, '👟': Footprints, '💻': Laptop, '📱': Smartphone, '🎮': Gamepad2, '📚': BookOpen,
  '💄': Sparkles, '🎁': Gift, '💊': HeartPulse, '🏥': Hospital, '🏃': Footprints, '💪': Dumbbell,
  '🏋': Dumbbell, '🩺': Stethoscope, '🩹': Bandage, '🏠': House, '💡': Lightbulb, '🔧': Wrench,
  '🛋': Sofa, '🪴': Flower2, '🧹': Brush, '🏗': Hammer, '🛁': Bath, '🔑': KeyRound, '🪑': Armchair,
  '🎬': Clapperboard, '🎵': Music, '🎭': Drama, '🎪': Tent, '🏖': TreePalm, '🎯': Target,
  '💰': Coins, '💳': CreditCard, '📈': TrendingUp, '📉': TrendingDown, '🏦': Landmark,
  '💵': Banknote, '🏧': Banknote, '💎': Gem, '🪙': Coins, '💹': ChartColumn, '👛': Wallet,
  '💼': Briefcase, '🤝': Handshake, '👔': Shirt, '🏢': Building2, '📊': ChartColumn,
  '📋': ClipboardList, '✍': PenLine, '🖥': Monitor, '📞': Phone, '📧': Mail, '👪': Users,
  '💝': Heart, '🤲': HandHeart, '👶': Baby, '🍀': Clover, '⭐': Star, '🏆': Trophy, '🎉': PartyPopper,
  '🎊': PartyPopper, '🌱': Sprout, '🌍': Globe, '☀': Sun, '🌙': Moon, '⚡': Zap, '🔥': Flame,
  '💧': Droplets, '🌊': Waves, '🐾': PawPrint, '🐶': PawPrint, '🛒': ShoppingCart,
  '🧺': ShoppingBasket, '🥬': Salad, '🥦': Salad, '🍎': Apple, '🌽': Wheat, '🥕': Carrot,
  '💍': Gem, '🎓': GraduationCap, '📷': Camera, '🎸': Guitar, '🛥': Sailboat, '🎨': Palette,
  '🔁': Repeat, '📦': Package, '🐷': PiggyBank,
}

/** The line icon for a saved emoji, or undefined when there is none. */
export function findIcon(emoji: string): LucideIcon | undefined {
  // Some emoji carry an invisible "show in colour" mark at the end.
  return ICONS[emoji.replace(/\uFE0F/g, '')]
}
