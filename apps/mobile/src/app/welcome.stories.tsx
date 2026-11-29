import type { Meta, StoryObj } from "@storybook/react-native";
import Index from "./welcome";

const meta: Meta<typeof Index> = {
  title: "Screens/Welcome",
  component: Index,
};

export default meta;

type Story = StoryObj<typeof Index>;

export const Default: Story = {};
